// Optional FFmpeg integration test. Exercise actual MP4Box samples without a decoder or a server.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test, before, after } = require('node:test');
const mp4 = require('mp4box');
const { mocks } = require('./tv.cjs');
const { generate } = require('./simulator-media.cjs');
const { seekGroups } = require('./simulator-cast.cjs');
const { attachProgressive } = require('../src/media/progressive');

const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'bili-mp4-'));
after(() => fs.rmSync(directory, { recursive: true, force: true }));
before(() => generate(directory));

// A synchronous source buffer. Estimate the visible interval using presentation
// times, including reordered frames. The simulator must still verify real eviction.
class TrackBuffer extends EventTarget {
  ranges = [];
  nextSample = 0;
  get buffered() {
    return {
      length: this.ranges.length,
      start: (i) => this.ranges[i][0],
      end: (i) => this.ranges[i][1],
    };
  }
  appendBuffer() {
    if (!this.fragment) return; // Initialization segment.
    this.ranges.push(this.fragment);
    this.fragment = undefined;
    const merged = [];
    for (const interval of this.ranges.sort((a, b) => a[0] - b[0])) {
      const last = merged.at(-1);
      if (!last || last[1] + 0.04 < interval[0]) merged.push(interval);
      else last[1] = Math.max(last[1], interval[1]);
    }
    this.ranges = merged;
  }
  remove(start, end) {
    const kept = [];
    for (const [a, b] of this.ranges) {
      if (a < start) kept.push([a, Math.min(b, start)]);
      if (b > end) kept.push([Math.max(a, end), b]);
    }
    this.ranges = kept;
  }
  covers(time) {
    return this.ranges.some(([start, end]) => start <= time && time < end);
  }
}

// MP4Box 0.5.4 emits a moof and one mdat per sample. Verify every payload
// against the indexed source so a stale fragment cannot pass by duration alone.
function inspect(bytes, samples, original) {
  const view = Buffer.from(bytes);
  let start = Infinity,
    end = -Infinity,
    count = 0;
  for (let i = 0; i < view.length; ) {
    const size = view.readUInt32BE(i);
    assert(size >= 8 && i + size <= view.length);
    const type = view.toString('ascii', i + 4, i + 8);
    if (type === 'mdat') {
      const sample = samples[count++];
      const { offset, cts, duration, timescale } = sample;
      assert.equal(size, sample.size + 8);
      assert(
        view.subarray(i + 8, i + size).equals(original.subarray(offset, offset + sample.size)),
        'Wrong sample bytes',
      );
      start = Math.min(start, cts / timescale);
      end = Math.max(end, (cts + duration) / timescale);
    } else assert.equal(type, 'moof');
    i += size;
  }
  assert.equal(count, samples.length);
  assert(start < end);
  return [start, end];
}

for (const name of ['small.mp4', 'flash.mp4', 'large.mp4']) {
  test('varied seeks keep both tracks playable in ' + name, async (t) => {
    const input = fs.readFileSync(path.join(directory, name));
    const tracks = [];
    const platform = mocks['@amazon-devices/react-native-w3cmedia'];
    const old = platform.MediaSource,
      http = global.XMLHttpRequest;
    let source,
      release,
      timer,
      failure,
      now = 1000,
      read = 0,
      peak = 0,
      checked = 0;
    t.after(() => {
      release?.destroy();
      platform.MediaSource = old;
      global.XMLHttpRequest = http;
    });
    platform.MediaSource = class extends EventTarget {
      static isTypeSupported() {
        return true;
      }
      addSourceBuffer() {
        const buffer = new TrackBuffer();
        tracks.push(buffer);
        return buffer;
      }
    };
    t.mock.method(URL, 'createObjectURL', (ms) => {
      source = ms;
      return 'blob:fixture';
    });
    t.mock.method(URL, 'revokeObjectURL', () => {});
    global.XMLHttpRequest = class {
      status = 206;
      open() {}
      setRequestHeader(key, value) {
        assert.equal(key, 'Range');
        const [, start, end] = /^bytes=(\d+)-(\d+)$/.exec(value);
        this.start = Number(start);
        this.end = Math.min(Number(end), input.length - 1);
      }
      getResponseHeader() {
        return 'bytes ' + this.start + '-' + this.end + '/' + input.length;
      }
      send() {
        const base = input.byteOffset;
        this.response = input.buffer.slice(base + this.start, base + this.end + 1);
        read += this.response.byteLength;
        this.onload();
      }
      abort() {
        this.onabort();
      }
    };

    const file = mp4.createFile();
    t.mock.method(mp4, 'createFile', () => file);
    const media = Object.assign(new EventTarget(), {
      currentTime: 0,
      removeAttribute() {},
      load() {},
    });
    const ready = attachProgressive(
      media,
      'http://fixture.invalid/media.mp4',
      (r) => (release = r),
      (e) => (failure ??= Error(e)),
    );
    const seek = file.seek.bind(file),
      segment = file.onSegment;
    const unset = file.unsetSegmentOptions.bind(file);
    // Record retained input before the reader can retire the old cursor.
    file.unsetSegmentOptions = (id) => {
      peak = Math.max(
        peak,
        file.stream.buffers.reduce((sum, b) => sum + b.byteLength, 0),
      );
      return unset(id);
    };
    file.seek = (...args) => {
      const result = seek(...args);
      for (const { user, trak } of file.fragmentedTracks) user.buffer.nextSample = trak.nextSample;
      return result;
    };
    file.onSegment = (id, track, bytes, next) => {
      const buffer = track.buffer;
      const samples = file.getTrackById(id).samples.slice(buffer.nextSample, next);
      try {
        buffer.fragment = inspect(bytes, samples, input);
      } catch (e) {
        failure = e;
        throw e;
      }
      checked += samples.length;
      buffer.nextSample = next;
      segment(id, track, bytes, next);
    };

    t.mock.method(Date, 'now', () => now);
    t.mock.method(global, 'setTimeout', (fn, ms) => (timer = { fn, ms }));
    t.mock.method(global, 'clearTimeout', (id) => {
      if (timer === id) timer = undefined;
    });
    async function fill() {
      // Drive only the production reader's next scheduled pump. A 300 ms
      // timer means it has enough data and is waiting for the playhead.
      for (let i = 0; timer && i < 1000; i++) {
        const { fn } = timer;
        timer = undefined;
        await fn();
        if (timer?.ms === 300) break;
        assert(i < 999, 'Reader failed to settle');
      }
      if (failure) throw failure;
    }
    async function advance(start) {
      for (let i = 1; i <= 8; i++) {
        now += 500;
        media.currentTime = start + i * 0.5;
        await fill();
      }
    }

    source.dispatchEvent(new Event('sourceopen'));
    const { needsReload } = await ready;
    await fill();
    assert.equal(tracks.length, 2);
    await advance(0);
    let reloads = 0;
    for (const [index, [target]] of seekGroups('varied').entries()) {
      // Keep the same reader for this stress test even when the app would
      // replace the decoder. Check the recommendation separately.
      if (needsReload(target)) {
        assert(index >= 32);
        reloads++;
      }
      now += 3000;
      media.currentTime = target;
      media.dispatchEvent(new Event('seeking'));
      await fill();
      assert(
        tracks.every((b) => b.covers(target)),
        'Missing sample at ' + target,
      );
      if (tracks.every((b) => b.ranges.at(-1)[0] <= target))
        assert.equal(needsReload(target), false, 'reuse a target in the active ranges');
      await advance(target);
      assert(
        tracks.every((b) => b.covers(target + 4)),
        'Gap after ' + target,
      );
    }
    assert(checked > 0);
    assert(reloads > 0, 'also renew at lower resolutions after repeated discontinuities');
    const mib = (n) => Math.round((n / 1048576) * 100) / 100;
    t.diagnostic(
      JSON.stringify({ checked, requestedMiB: mib(read), peakInputAtSeekMiB: mib(peak) }),
    );
  });
}
