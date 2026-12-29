import type { VideoPlayer, SourceBuffer } from '@amazon-devices/react-native-w3cmedia';
import type { Release } from './engine';
type Size = { width: number; height: number };
type Track = {
  buffer: SourceBuffer;
  queue: ArrayBuffer[];
  bytes: number;
  samples: number;
  released: number;
  dispose: () => void;
};
// Vega's native URL player can stall before issuing a cleartext LAN request.
// Read the sender's file by ranges and feed its existing tracks to native MSE.
import { MediaSource } from '@amazon-devices/react-native-w3cmedia';
import { createFile } from 'mp4box';

const CHUNK = 256 * 1024,
  MAX_WHOLE = 8 * 1024 * 1024;
const FORWARD_SECONDS = 10;
const PREFETCH_BYTES = 10 * 1024 * 1024;
const TRIM_AFTER_SECONDS = 12;
const KEEP_BEHIND_SECONDS = 5;
// Simulator sessions started missing pictures or closing after extensive
// seeking at 1080p60 and 4K. Renew before the first observed failure, only
// on a jump that would already need to replace the current buffer.
const MAX_DISCONTINUITIES = 32;

// Retain the full network reserve during normal playback. Two jumps inside
// one buffer window suggest that further prefetches may be discarded.
export class Mp4ReadAhead {
  private last?: number;
  private repeated = false;
  private readonly reduced: number;

  constructor(bytes: number, duration: number) {
    // Average bitrate is an estimate. Fragment boundaries and the minimum
    // duration can put the actual buffered byte count over the target.
    this.reduced =
      Number.isSafeInteger(bytes) && bytes > 0 && Number.isFinite(duration) && duration > 0
        ? Math.min(FORWARD_SECONDS, Math.max(6, Math.floor((PREFETCH_BYTES * duration) / bytes)))
        : FORWARD_SECONDS;
  }

  private recent(now: number) {
    return this.last !== undefined && now >= this.last && now - this.last < FORWARD_SECONDS * 1000;
  }

  seek(now: number) {
    this.repeated = this.recent(now);
    this.last = now;
  }

  seconds(now: number) {
    return this.repeated && this.recent(now) ? this.reduced : FORWARD_SECONDS;
  }
}
function range(url: string, start: number, rangeOnly = false) {
  const xhr = new XMLHttpRequest();
  const promise = new Promise<{ content: ArrayBuffer; size: number }>((resolve, reject) => {
    xhr.open('GET', url);
    xhr.responseType = 'arraybuffer';
    xhr.timeout = 12000;
    xhr.setRequestHeader('Range', 'bytes=' + start + '-' + (start + CHUNK - 1));
    xhr.onreadystatechange = () => {
      if (xhr.readyState === 2 && xhr.status === 200) {
        const size = Number(xhr.getResponseHeader('Content-Length'));
        if (rangeOnly || !size || size > MAX_WHOLE || start !== 0) xhr.abort();
      }
    };
    xhr.onprogress = (e) => {
      if (e.loaded > MAX_WHOLE) xhr.abort();
    };
    xhr.onload = () => {
      if (xhr.status >= 400) {
        reject(Error('视频源返回 HTTP ' + xhr.status));
        return;
      }
      const content: unknown = xhr.response,
        header = xhr.getResponseHeader('Content-Range') || '';
      const m = /^bytes (\d+)-(\d+)\/(\d+)$/i.exec(header);
      if (!(content instanceof ArrayBuffer)) {
        reject(Error('Invalid response'));
        return;
      }
      if (
        xhr.status === 200 &&
        start === 0 &&
        content?.byteLength > 0 &&
        content.byteLength <= MAX_WHOLE
      ) {
        resolve({ content, size: content.byteLength });
        return;
      }
      if (
        xhr.status !== 206 ||
        !m ||
        Number(m[1]) !== start ||
        content?.byteLength !== Number(m[2]) - start + 1 ||
        content.byteLength > CHUNK
      ) {
        reject(Error('手机未返回可用的 MP4 字节范围'));
        return;
      }
      resolve({ content, size: Number(m[3]) });
    };
    xhr.onerror = xhr.ontimeout = () => reject(Error('无法读取手机的视频'));
    xhr.onabort = () => reject(Error('手机未提供分段读取'));
    xhr.send();
  });
  return { promise, cancel: () => xhr.abort() };
}
// Some native URL sessions render frames but report videoWidth=0. Inspect
// only the file header, without opening a second media player or decoding.
export async function probeMp4Size(url: string, signal: AbortSignal) {
  const file = createFile(false);
  let video: Size | undefined,
    next = 0,
    request: ReturnType<typeof range> | undefined;
  file.onReady = (info) => {
    video = info.videoTracks[0]?.video;
  };
  const cancel = () => request?.cancel();
  signal.addEventListener('abort', cancel);
  try {
    for (let i = 0; i < 4 && !signal.aborted && !video; i++) {
      request = range(url, next, true);
      const { content, size } = await request.promise;
      const offset = file.appendBuffer(Object.assign(content, { fileStart: next }));
      if (!Number.isFinite(offset) || offset === next || offset >= size) break;
      next = offset;
    }
    return video;
  } finally {
    signal.removeEventListener('abort', cancel);
    file.stop();
  }
}
// Stop feeding both tracks before waiting. Clearing the source during a
// native append can block the calling thread, especially on 4K streams.
export async function closeMp4Source(
  media: VideoPlayer | null,
  url: string,
  buffers: SourceBuffer[],
) {
  const listeners = new Map<SourceBuffer, () => void>();
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    const pending = buffers.filter((buffer) => buffer.updating);
    if (pending.length) {
      const idle = await new Promise<boolean>((resolve) => {
        let left = pending.length;
        for (const buffer of pending) {
          const done = () => {
            if (listeners.delete(buffer)) {
              buffer.removeEventListener('updateend', done);
              if (--left === 0) resolve(true);
            }
          };
          listeners.set(buffer, done);
          buffer.addEventListener('updateend', done);
        }
        timeout = setTimeout(() => resolve(false), 500);
      });
      if (!idle) {
        // Let MediaLifetime release the handle asynchronously instead.
        console.warn('MP4 buffer release timeout');
        return;
      }
    }
    // load() can block input for the duration of the native shutdown. Only
    // reset a player that will be reused. Otherwise deinitialize() detaches it.
    if (media) {
      media.removeAttribute('src');
      media.load();
    }
  } catch {
    console.warn('MP4 source detach incomplete');
  } finally {
    clearTimeout(timeout);
    for (const [buffer, done] of listeners) buffer.removeEventListener('updateend', done);
    URL.revokeObjectURL(url);
  }
}

export function attachProgressive(
  media: VideoPlayer,
  url: string,
  register: (player: Release) => void,
  onFailure: (code: string) => void,
) {
  const ms = new MediaSource(),
    file = createFile(),
    tracks = new Map<number, Track>();
  let next = 0,
    objectUrl: string | undefined,
    closing: Promise<void> | undefined,
    size = Infinity,
    prefetch: Mp4ReadAhead | undefined,
    eof = false,
    dead = false,
    pendingSeek: number | undefined,
    seekGeneration = 0,
    prunedGeneration = 0,
    request: ReturnType<typeof range> | undefined,
    timer: ReturnType<typeof setTimeout> | undefined,
    metadata = false,
    pumping = false;
  type Result = { duration: number; video: Size; needsReload(position: number): boolean };
  let resolve!: (value: Result) => void, reject!: (e: unknown) => void;
  const ready = new Promise<Result>((ok, no) => {
    resolve = ok;
    reject = no;
  });
  function error(e: unknown) {
    if (dead) return;
    reject(e);
    destroy();
    onFailure('MP4');
  }
  function destroy(mode?: 'deinitialize') {
    if (dead) return closing;
    dead = true;
    if (!metadata) reject(Error('Playback canceled'));
    const buffers: SourceBuffer[] = [];
    tracks.forEach((track) => {
      buffers.push(track.buffer);
      track.dispose();
      track.queue.length = 0;
      track.bytes = 0;
    });
    tracks.clear();
    clearTimeout(timer);
    request?.cancel();
    file.stop();
    ms.removeEventListener('sourceopen', pump);
    media.removeEventListener('seeking', onSeek);
    if (objectUrl) {
      if (ms.readyState === 'closed') URL.revokeObjectURL(objectUrl);
      else closing = closeMp4Source(mode === 'deinitialize' ? null : media, objectUrl, buffers);
      objectUrl = undefined;
    }
    return closing;
  }
  register({ destroy });
  function push(track: Track) {
    if (dead || track.buffer.updating || pendingSeek !== undefined) return;
    if (track.queue.length) {
      try {
        const bytes = track.queue.shift();
        track.bytes -= bytes?.byteLength || 0;
        track.buffer.appendBuffer(new Uint8Array(bytes!));
      } catch (e) {
        error(e);
      }
      return;
    }
    if (
      eof &&
      ms.readyState === 'open' &&
      Array.from(tracks.values()).every((t) => !t.buffer.updating && !t.queue.length)
    ) {
      try {
        ms.endOfStream();
      } catch (e) {
        error(e);
      }
    }
  }
  function schedule(ms: number) {
    clearTimeout(timer);
    if (!dead && !eof) timer = setTimeout(pump, ms);
  }
  file.onError = (e) => error(Error('MP4 文件无法解析'));
  file.onReady = (info) => {
    try {
      const candidates = [info.videoTracks?.[0], info.audioTracks?.[0]].filter(
        (t) => t !== undefined,
      );
      if (!info.videoTracks?.[0]?.video) throw Error('手机提供的文件缺少视频轨');
      for (const t of candidates) {
        const mime = (t.video ? 'video' : 'audio') + '/mp4; codecs="' + t.codec + '"';
        if (!MediaSource.isTypeSupported(mime)) throw Error('本机不支持手机视频的编码');
        const buffer = ms.addSourceBuffer(mime),
          track: Track = {
            buffer,
            queue: [],
            bytes: 0,
            samples: t.video ? 48 : 95,
            released: 0,
            dispose: () => {},
          };
        tracks.set(t.id, track);
        const update = () => {
          if (dead) return;
          push(track);
          schedule(0);
        };
        const failed = () => error(Error('MP4 解码失败'));
        buffer.addEventListener('updateend', update);
        buffer.addEventListener('error', failed);
        track.dispose = () => {
          buffer.removeEventListener('updateend', update);
          buffer.removeEventListener('error', failed);
        };
        file.setSegmentOptions(t.id, track, { nbSamples: track.samples, rapAlignement: false });
      }
      console.info(
        'BiliTV cast tracks video ' + info.videoTracks.length + ' audio ' + info.audioTracks.length,
      );
      ms.duration = info.duration / info.timescale;
      prefetch = new Mp4ReadAhead(size, info.duration / info.timescale);
      for (const init of file.initializeSegmentation()) {
        const track = tracks.get(init.id);
        if (!track) throw Error('Missing track');
        track.bytes += init.buffer.byteLength;
        track.queue.push(init.buffer);
        push(track);
      }
      file.start();
      metadata = true;
      const video = info.videoTracks[0].video;
      resolve({
        duration: info.duration / info.timescale,
        video,
        needsReload: (position) =>
          !dead && seekGeneration >= MAX_DISCONTINUITIES && !isBuffered(position),
      });
    } catch (e) {
      error(e);
    }
  };
  file.onSegment = (id, track, bytes, sample) => {
    if (dead) return;
    const target = tracks.get(id);
    if (!target) return;
    if (target.queue.length >= 16 || target.bytes + bytes.byteLength > 8 * 1024 * 1024) {
      error(Error('Segment queue limit'));
      return;
    }
    target.bytes += bytes.byteLength;
    target.queue.push(bytes);
    // MP4Box only releases samples above its last cursor. Rewind that cursor
    // before releasing the first new fragment on a backwards jump.
    if (sample <= target.released)
      file.releaseUsedSamples(id, Math.max(0, sample - target.samples));
    file.releaseUsedSamples(id, sample);
    target.released = sample;
    push(target);
  };
  function onSeek() {
    if (dead || !metadata) return;
    const target = media.currentTime;
    if (!Number.isFinite(target)) return;
    prefetch?.seek(Date.now());
    // Ranges can stay visible until an asynchronous remove completes.
    if (pendingSeek === undefined && isBuffered(target)) {
      for (const track of tracks.values()) push(track);
      return;
    }
    // Coalesce keys while the demuxer or either source buffer is busy.
    pendingSeek = target;
    seekGeneration++;
    eof = false;
    request?.cancel();
    schedule(0);
  }
  // Only the last continuous range leads to the reader's current cursor.
  // Playing an earlier range can stall at a gap while the reader fills the tail.
  // Check exact coverage. Even a gap shorter than a tenth of a second can
  // leave Vega waiting for an earlier frame indefinitely.
  function isBuffered(position: number) {
    return Array.from(tracks.values()).every(({ buffer }) => {
      const ranges = buffer.buffered;
      const last = ranges.length - 1;
      return last >= 0 && ranges.start(last) <= position && ranges.end(last) > position;
    });
  }
  // A small offset near the start of a file still counts toward read-ahead.
  function ahead(track: Track, position: number) {
    const b = track.buffer.buffered;
    for (let i = 0; i < b.length; i++) {
      if (b.start(i) <= position + 0.1 && b.end(i) >= position) return b.end(i) - position;
    }
    return 0;
  }
  // The buffers may evict different timestamps. When either track needs a new
  // cursor, remove both tails, including a range that straddles the target.
  // Otherwise a full audio reserve can stop reads before video has any data.
  function discardFuture(track: Track, target: number) {
    const ranges = track.buffer.buffered;
    for (let i = 0; i < ranges.length; i++) {
      if (ranges.end(i) <= target) continue;
      const start = ranges.start(i);
      const end = ranges.end(ranges.length - 1);
      if (end <= start) break;
      track.buffer.remove(start, end);
      return true;
    }
    return false;
  }
  async function pump() {
    if (dead || pumping || eof) return;
    if (pendingSeek !== undefined) {
      if (Array.from(tracks.values()).some((t) => t.buffer.updating)) {
        schedule(100);
        return;
      }
      try {
        if (prunedGeneration !== seekGeneration) {
          if (isBuffered(pendingSeek)) {
            pendingSeek = undefined;
            for (const track of tracks.values()) push(track);
            return schedule(0);
          }
          prunedGeneration = seekGeneration;
          let removed = false;
          for (const track of tracks.values()) {
            if (discardFuture(track, pendingSeek)) removed = true;
          }
          // updateend will resume the seek. Keep the polling fallback for Vega.
          if (removed) return schedule(100);
        }
        // MP4Box retains partial fragments across seek(). Mixing old and new timestamps in
        // one append can stall both native source buffers even when the new range arrived.
        for (const [id, track] of tracks) {
          file.unsetSegmentOptions(id);
          file.setSegmentOptions(id, track, { nbSamples: track.samples, rapAlignement: false });
        }
        const keyframe = file.seek(pendingSeek, true);
        const gap = pendingSeek - keyframe.time;
        // Seeking each track independently can skip interleaved audio before the
        // target. Then MP4Box retains ranges whose audio bytes were never read.
        // Start at the earlier random access point on both tracks. One microsecond
        // avoids rounding down to the previous keyframe on timescale conversion.
        next =
          tracks.size > 1 && gap > 0.1 && gap <= FORWARD_SECONDS && keyframe.time >= 0
            ? file.seek(keyframe.time + 0.000001, true).offset
            : keyframe.offset;
        if (!Number.isSafeInteger(next) || next < 0) throw Error('Invalid MP4 seek offset');
        pendingSeek = undefined;
        for (const track of tracks.values()) {
          track.queue.length = 0;
          track.bytes = 0;
        }
      } catch (e) {
        error(e);
        return;
      }
    }
    const forward = prefetch?.seconds(Date.now()) ?? FORWARD_SECONDS;
    for (const t of tracks.values()) {
      const b = t.buffer.buffered;
      if (!t.buffer.updating && b.length && media.currentTime - b.start(0) > TRIM_AFTER_SECONDS) {
        t.buffer.remove(b.start(0), media.currentTime - KEEP_BEHIND_SECONDS);
        schedule(250);
        return;
      }
      if (t.queue.length > 1 || ahead(t, media.currentTime) > forward) {
        schedule(300);
        return;
      }
    }
    pumping = true;
    const generation = seekGeneration;
    try {
      request = range(url, next);
      const part = await request.promise;
      if (dead || generation !== seekGeneration) return;
      size = part.size;
      next = file.appendBuffer(Object.assign(part.content, { fileStart: next }));
      if (!Number.isFinite(next)) throw Error('找不到下一个视频分段');
      if (next >= size) {
        file.flush();
        eof = true;
        if (!metadata) throw Error('无法读取视频索引');
        for (const t of tracks.values()) push(t);
      }
    } catch (e) {
      if (!dead && generation === seekGeneration) error(e);
    } finally {
      pumping = false;
      request = undefined;
      schedule(0);
    }
  }
  media.addEventListener('seeking', onSeek);
  ms.addEventListener('sourceopen', pump);
  // Vega takes the source out of its global registry when resolving a blob URL.
  // Assigning srcObject directly leaves an entry behind on each cast.
  try {
    // The DOM declaration names the browser's MediaSource. The Vega overload
    // consumes the SDK's MediaSource, which also implements the RN Blob API.
    const urls = URL as typeof URL & { createObjectURL(source: MediaSource): string };
    objectUrl = urls.createObjectURL(ms);
    media.src = objectUrl;
  } catch (e) {
    error(e);
  }
  return ready;
}
