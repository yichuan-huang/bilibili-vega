const test = require('node:test');
const assert = require('node:assert/strict');
const { act, mount, unmount, players, events, storage, rn } = require('./tv.cjs');
const api = require('../api');
const Player = require('../Player').default;
require('../index');

function appFixture(t, collect) {
  // Model the Vega runtime independently of Node's optional --expose-gc flag.
  const original = Object.getOwnPropertyDescriptor(globalThis, 'gc');
  globalThis.gc = collect;
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'gc', original);
    else delete globalThis.gc;
  });
  storage.clear();
  storage.set('cast.enabled', '0');
  t.mock.method(global, 'fetch', async (url) => ({
    ok: true,
    json: async () => ({ code: 0, data: url.includes('nav') ? { isLogin: false } : { list: [] } }),
  }));
  t.mock.method(api, 'videoDetails', async (item) => ({
    ...item,
    cid: 42,
    title: 'Sample episode',
    image: 'https://example.invalid/private',
    queue: [{ title: 'Extra' }],
  }));
  t.mock.method(api, 'playback', async () => ({
    parts: [{ url: 'https://example.invalid/clip.mp4', seconds: 90 }],
  }));
}
const link = 'pkg://com.yichuanhuang.bilibilivega.main?bvid=BV1234567890';
test('Home releases native media before returning from the background callback', async (t) => {
  appFixture(t);
  const tree = await mount(rn.App, {});
  t.after(() => unmount(tree));
  await act(async () => events.emit('url', { url: link }));
  const media = players.at(-1);
  const asyncRelease = t.mock.method(media, 'deinitialize');
  const calls = [];
  const memory = require('./tv.cjs').mocks['./src/NativeBiliMemory'];
  t.mock.method(memory, 'releaseFreePages', () => calls.push('trim'));
  const surface = tree.root.findByType('Surface');
  await act(async () => surface.props.onSurfaceViewCreated('fixture'));
  t.mock.method(media, 'clearSurfaceHandle', (id) => calls.push('surface ' + id));
  t.mock.method(media, 'removeAttribute', (key) => calls.push('remove ' + key));
  t.mock.method(media, 'load', () => calls.push('detach'));
  const syncRelease = t.mock.method(media, 'deinitializeSync', () => {
    calls.push('release');
    media.active = false;
    return 'success';
  });
  assert.equal(media.active, true);
  let activeAtReturn;
  await act(async () => {
    events.emit('change', 'background');
    activeAtReturn = media.active;
    events.emit('change', 'background');
  });
  assert.equal(activeAtReturn, false);
  assert.equal(syncRelease.mock.callCount(), 1);
  assert.equal(asyncRelease.mock.callCount(), 0);
  assert.deepEqual(calls, ['surface fixture', 'remove src', 'detach', 'release', 'trim']);
  await act(async () => events.emit('change', 'active'));
  assert.match(JSON.stringify(tree.toJSON()), /继续观看/);
});
test('Home aborts both outstanding writes before synchronous native release', async (t) => {
  const { mocks } = require('./tv.cjs');
  const sdk = mocks['@amazon-devices/react-native-w3cmedia'];
  const Source = sdk.MediaSource;
  t.after(() => {
    sdk.MediaSource = Source;
  });
  sdk.MediaSource = class {};
  const { MediaLifetime, releaseForBackground } = require('../src/media/lifetime');
  const { PlaybackVideo } = require('../src/media/playbackVideo');
  const calls = [];
  const media = new PlaybackVideo();
  const track = (id, updating = true) => ({
    updating,
    abort() {
      this.updating = false;
      calls.push(id);
    },
  });
  const source = new sdk.MediaSource();
  source.sourceBuffers = {
    length: 3,
    0: track('video'),
    1: track('idle', false),
    2: track('audio'),
  };
  const session = new MediaLifetime(media, () => calls.push('surface'));
  await session.initialize();
  media.srcObject = source;
  t.mock.method(media, 'pause', () => calls.push('pause'));
  t.mock.method(media, 'load', () => calls.push('detach'));
  t.mock.method(media, 'deinitializeSync', () => {
    calls.push('release');
    media.active = false;
    return 'success';
  });
  session.adapter = { destroy: () => calls.push('adapter') };
  releaseForBackground();
  const beforeReturn = [...calls];
  releaseForBackground();
  session.release();
  await new Promise(setImmediate);
  assert.deepEqual(beforeReturn, ['surface', 'video', 'audio', 'pause', 'detach', 'release']);
  assert.deepEqual(calls, [...beforeReturn, 'adapter']);
  assert.equal(media.active, false);
});

test('a buffer that stays busy after abort keeps its native event route', (t) => {
  const { mocks } = require('./tv.cjs');
  const sdk = mocks['@amazon-devices/react-native-w3cmedia'];
  const Source = sdk.MediaSource;
  t.after(() => {
    sdk.MediaSource = Source;
  });
  sdk.MediaSource = class {};
  const { PlaybackVideo } = require('../src/media/playbackVideo');
  const media = new PlaybackVideo();
  const source = new sdk.MediaSource();
  const buffer = { updating: true, abort: t.mock.fn() };
  source.sourceBuffers = { length: 1, 0: buffer };
  media.srcObject = source;
  assert.equal(media.abortUpdates(), false);
  assert.equal(buffer.abort.mock.callCount(), 1);
  buffer.updating = false;
  assert.equal(media.abortUpdates(), true);
  assert.equal(buffer.abort.mock.callCount(), 1);
});

test('Home preserves updateend if the SDK cannot abort a write on the second track', async (t) => {
  appFixture(t);
  const { mocks } = require('./tv.cjs');
  const sdk = mocks['@amazon-devices/react-native-w3cmedia'];
  const Source = sdk.MediaSource;
  t.after(() => {
    sdk.MediaSource = Source;
  });
  sdk.MediaSource = class {};
  const audio = {
    updating: true,
    abort() {
      throw Error('Still removing a range');
    },
  };
  const source = new sdk.MediaSource();
  source.sourceBuffers = { length: 2, 0: { updating: false }, 1: audio };
  const calls = [];
  let finish;
  const drain = new Promise((resolve) => {
    finish = resolve;
  });
  api.playback.mock.mockImplementation(async () => ({ manifest: { format: 'hls' } }));
  t.mock.method(
    require('../src/media/adaptive'),
    'attachAdaptive',
    async (media, _, q, start, register) => {
      media.srcObject = source;
      register({
        destroy: () => {
          calls.push('adapter');
          return drain;
        },
      });
      return { options: [] };
    },
  );
  const tree = await mount(rn.App, {});
  t.after(() => unmount(tree));
  await act(async () => events.emit('url', { url: link }));
  const media = players.at(-1);
  t.mock.method(media, 'pause', () => calls.push('pause'));
  t.mock.method(media, 'load', () => calls.push('detach'));
  t.mock.method(media, 'deinitializeSync', () => {
    calls.push('sync');
    return 'success';
  });
  t.mock.method(media, 'deinitialize', async () => {
    media.active = false;
    calls.push('native');
  });
  const { MediaLifetime, releaseForBackground } = require('../src/media/lifetime');
  let inCallback;
  await act(async () => {
    events.emit('change', 'background');
    inCallback = [...calls];
    releaseForBackground();
  });
  const next = new MediaLifetime(
    { initialize: async () => calls.push('open'), pause() {}, deinitialize: async () => {} },
    () => {},
  );
  const opening = next.initialize();
  await Promise.resolve();
  const waiting = [...calls];
  audio.updating = false;
  finish();
  assert.equal(await opening, true);
  next.release();
  assert.deepEqual(inCallback, ['pause', 'adapter']);
  assert.deepEqual(waiting, ['pause', 'adapter']);
  assert.deepEqual(calls, ['pause', 'adapter', 'native', 'open']);
});

test('Home bounds a stuck busy adapter and never destroys the next player on late completion', async (t) => {
  const { MediaLifetime, releaseForBackground } = require('../src/media/lifetime');
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const warnings = t.mock.method(console, 'warn', () => {});
  const calls = [];
  let resolve;
  const stuck = new Promise((done) => {
    resolve = done;
  });
  const make = (busy) =>
    new MediaLifetime(
      {
        abortUpdates: () => !busy,
        initialize: async () => calls.push('open'),
        pause: () => calls.push('pause'),
        deinitialize: async () => calls.push('async'),
        removeAttribute() {},
        load: () => calls.push('detach'),
        deinitializeSync: () => {
          calls.push('sync');
          return 'success';
        },
      },
      () => calls.push('hide'),
    );
  const first = make(true);
  await first.initialize();
  first.adapter = { destroy: () => stuck };
  releaseForBackground();
  first.release();
  const next = make(false);
  const ready = next.initialize();
  t.mock.timers.tick(749);
  await Promise.resolve();
  assert.deepEqual(calls, ['open', 'hide', 'pause']);
  t.mock.timers.tick(1);
  assert.equal(await ready, true);
  resolve();
  await Promise.resolve();
  releaseForBackground();
  next.release();
  assert.deepEqual(calls.slice(3), ['async', 'open', 'hide', 'pause', 'detach', 'sync']);
  assert.deepEqual(
    warnings.mock.calls.map((c) => c.arguments.join(' ')),
    ['Media cleanup incomplete adapter timeout'],
  );
});

test('an exiting player lets native teardown detach the source before the next player starts', async () => {
  const { MediaLifetime } = require('../src/media/lifetime');
  const calls = [];
  let finish;
  const waiting = new Promise((resolve) => (finish = resolve));
  const current = new MediaLifetime(
    {
      initialize() {},
      pause: () => calls.push('pause'),
      deinitialize() {
        calls.push('release');
        return waiting;
      },
    },
    () => {},
  );
  const next = new MediaLifetime(
    {
      initialize: () => calls.push('open'),
      pause() {},
      deinitialize() {},
    },
    () => {},
  );
  assert.ok(await current.initialize());
  current.adapter = { destroy: (mode) => calls.push(mode) };
  current.release();
  current.release();
  const opening = next.initialize();
  await new Promise((resolve) => setImmediate(resolve));
  const before = calls.slice();
  finish();
  assert.ok(await opening);
  next.release();
  assert.deepEqual(before, ['pause', 'deinitialize', 'release']);
  assert.deepEqual(calls, [...before, 'open']);
});

test('Home can release a previous player while its adapter is still closing', async () => {
  const { MediaLifetime, releaseForBackground } = require('../src/media/lifetime');
  const calls = [];
  let unlock;
  const done = new Promise((resolve) => (unlock = resolve));
  const makeSession = () =>
    new MediaLifetime(
      {
        abortUpdates: () => true,
        initialize: async () => calls.push('open'),
        pause: () => calls.push('pause'),
        removeAttribute: () => calls.push('remove'),
        load: () => calls.push('detach'),
        deinitialize: async () => calls.push('async'),
        deinitializeSync: () => {
          calls.push('sync');
          return 'success';
        },
      },
      () => calls.push('inactive'),
    );
  const first = makeSession();
  await first.initialize();
  first.adapter = { destroy: () => done };
  first.release();
  const next = makeSession();
  const starting = next.initialize();
  await Promise.resolve();
  releaseForBackground();
  next.release();
  unlock();
  assert.equal(await starting, false);
  assert.deepEqual(calls, ['open', 'pause', 'remove', 'detach', 'sync']);
  const normal = makeSession();
  assert.equal(await normal.initialize(), true);
  normal.release();
  assert.deepEqual(calls.slice(5), ['open', 'pause', 'async']);
});
test('Home cancels a pending native initialization once, even if JS cleanup runs later', async () => {
  const { MediaLifetime, releaseForBackground } = require('../src/media/lifetime');
  const calls = [];
  let abort;
  const pending = new Promise((_, reject) => (abort = reject));
  const session = new MediaLifetime(
    {
      initialize: () => {
        calls.push('init');
        return pending;
      },
      deinitializeSync: () => {
        calls.push('sync');
        abort(Error('Canceled'));
        return 'success';
      },
      deinitialize: async () => calls.push('async'),
    },
    () => calls.push('inactive'),
  );
  const opening = session.initialize();
  await new Promise(setImmediate);
  releaseForBackground();
  releaseForBackground();
  session.release();
  await assert.rejects(opening, /Canceled/);
  assert.deepEqual(calls, ['init', 'inactive', 'sync']);
});
async function suspend() {
  const tree = await mount(rn.App, {});
  await act(async () => events.emit('url', { url: link }));
  const media = players.at(-1);
  await act(async () => {
    media.currentTime = 36.8;
    media.dispatchEvent(new Event('timeupdate'));
  });
  await act(async () => events.emit('change', 'background'));
  await unmount(tree);
}
test('a fresh process prompts before resuming the right part, only once', async (t) => {
  appFixture(t);
  await suspend();
  const before = players.length;
  const resumed = await mount(rn.App, {});
  t.after(() => unmount(resumed));
  assert.equal(players.length, before);
  assert.match(JSON.stringify(resumed.toJSON()), /继续观看/);
  await act(async () => resumed.root.findAllByType('Pressable')[0].props.onPress());
  assert.equal(players.length, before + 1);
  const item = resumed.root.findByType(Player).props.item;
  assert.equal(item.cid, 42);
  assert.equal(Math.floor(item.startAt), 36);
  assert.equal(item.queue, undefined);
  assert.equal(item.image, undefined);
  await act(async () => events.emit('hardwareBackPress'));
  const again = await mount(rn.App, {});
  assert.doesNotMatch(JSON.stringify(again.toJSON()), /继续观看/);
  await unmount(again);
});
test('an explicit launch takes precedence over a suspended item', async (t) => {
  appFixture(t);
  await suspend();
  t.mock.method(rn.Linking, 'getInitialURL', async () => link.replace('1234567890', '9999999999'));
  const tree = await mount(rn.App, {});
  t.after(() => unmount(tree));
  assert.equal(tree.root.findByType(Player).props.item.id, 'BV9999999999');
});

test('suspended items expire, reject cast data and never cross account scopes', async () => {
  const { saveSuspended, takeSuspended } = require('../src/media/resume');
  const item = { title: 'Demo', id: 'BV1234567890', cid: 3, queue: [{ title: 'Other' }] };
  await saveSuspended('7', { item, paused: false });
  assert.equal(await takeSuspended('8'), null);
  assert.equal((await takeSuspended('7')).item.cid, 3);
  assert.equal(await takeSuspended('7'), null);
  await saveSuspended('7', { item: { ...item, castKey: 1 }, paused: false });
  assert.equal(await takeSuspended('7'), null);
  await saveSuspended('7', {
    item: { ...item, directUrl: 'https://example.invalid/signed' },
    paused: true,
  });
  assert.equal(await takeSuspended('7'), null);
  await saveSuspended('7', { item, paused: false }, Date.now() - 86400001);
  assert.equal(await takeSuspended('7'), null);
  await saveSuspended(
    '7',
    { item: { title: 'Live', roomId: 7 }, paused: false },
    Date.now() - 1800001,
  );
  assert.equal(await takeSuspended('7'), null);
});
test('a live background return relaunches a fresh stream unless paused', async (t) => {
  appFixture(t);
  const { saveSuspended } = require('../src/media/resume');
  const item = { title: 'Room', roomId: 7 };
  await saveSuspended('guest', { item, paused: false });
  const live = await mount(rn.App, {});
  assert.equal(live.root.findByType(Player).props.item.roomId, 7);
  await act(async () => players.at(-1).pause());
  await act(async () => events.emit('change', 'background'));
  await unmount(live);
  const tree = await mount(rn.App, {});
  t.after(() => unmount(tree));
  assert.match(JSON.stringify(tree.toJSON()), /继续观看/);
  assert.equal(tree.root.findAllByType(Player).length, 0);
});

async function warmRoom(t, quality = 10000) {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'], now: 100000 });
  appFixture(t);
  // Use the real API selector with a different signed query on every request.
  api.playback.mock.restore();
  const { saveSuspended } = require('../src/media/resume');
  await saveSuspended('guest', { item: { roomId: 7, title: 'Room' }, paused: false });
  storage.set('bilitv.quality.live', String(quality));
  const requests = [];
  const loads = [];
  const hosts = ['first.invalid', 'second.invalid'];
  global.fetch.mock.mockImplementation(async (url) => {
    const ok = (data) => ({ ok: true, json: async () => ({ code: 0, data }) });
    if (!url.includes('getRoomPlayInfo')) return ok({ isLogin: false, live_status: 1 });
    const qn = Number(new URL(url).searchParams.get('qn'));
    requests.push(qn);
    const codec = {
      codec_name: 'avc',
      current_qn: qn,
      accept_qn: [10000, 250],
      base_url: '/live',
      url_info: hosts.map((name) => ({
        host: 'https://' + name,
        extra: '?ticket=' + requests.length,
      })),
    };
    const stream = [{ format: [{ format_name: 'fmp4', codec: [codec] }] }];
    return ok({ live_status: 1, playurl_info: { playurl: { stream } } });
  });
  t.mock.method(require('../src/media/adaptive'), 'attachAdaptive', async (v, source) => {
    loads.push(source.live);
    v.readyState = 4;
    return { player: { isBuffering: () => false } };
  });
  const tree = await mount(rn.App, {});
  t.after(() => unmount(tree));
  const tick = (ms) => act(async () => t.mock.timers.tick(ms));
  const change = (state) => act(async () => events.emit('change', state));
  async function fail(delay) {
    await act(async () => {
      const v = players.at(-1);
      v.error = { code: 2 };
      v.dispatchEvent(new Event('error'));
    });
    await tick(delay);
  }
  async function advance(seconds) {
    await act(async () => {
      const v = players.at(-1);
      for (let i = 0; i < seconds; i++) {
        v.currentTime++;
        v.dispatchEvent(new Event('timeupdate'));
        t.mock.timers.tick(1000);
      }
    });
  }
  return { requests, loads, hosts, change, tick, fail, advance, tree };
}

test('warm live return requests a fresh URL on the last working line', async (t) => {
  const { loads, change, tick, fail, advance } = await warmRoom(t);
  await fail(500);
  assert.equal(loads[1].line, 2);
  await advance(32);
  await change('background');
  assert.doesNotMatch(storage.get('bilitv.suspended.guest'), /invalid|ticket/);
  await tick(60000);
  await change('active');
  assert.equal(loads[2].url, 'https://second.invalid/live?ticket=3');
  assert.equal(loads[2].hasUntriedLine, true);
  assert.equal(loads[2].resumingBackup, true);
  assert.ok(!loads[1].resumingBackup);
  await fail(500);
  assert.equal(loads[3].url, 'https://first.invalid/live?ticket=4');
  assert.ok(!loads[3].resumingBackup);
});

test('a reordered live offer keeps the normal connection budget for the new primary', async (t) => {
  const { loads, hosts, change, fail, advance } = await warmRoom(t);
  await fail(500);
  await advance(4);
  await change('background');
  hosts.reverse();
  await change('active');
  assert.equal(loads[2].url, 'https://second.invalid/live?ticket=3');
  assert.equal(loads[2].line, 1);
  assert.ok(!loads[2].resumingBackup);
});

test('warm live return keeps a temporary downgrade until the preferred probe succeeds', async (t) => {
  const { requests, change, fail, advance } = await warmRoom(t);
  await fail(500);
  await fail(1000);
  assert.deepEqual(requests, [10000, 10000, 250]);
  await advance(4);
  await change('background');
  await change('active');
  assert.equal(requests[3], 250);
  assert.equal(storage.get('bilitv.quality.live'), '10000');
  await advance(44);
  assert.equal(requests.length, 4);
  await advance(1);
  assert.equal(requests[4], 10000);
});

for (const reason of ['expired', 'removed', 'changed setting', 'stalled', 'new room', 'paused']) {
  test('warm live return ignores a previous route when ' + reason, async (t) => {
    const { loads, requests, hosts, change, tick, fail, advance, tree } = await warmRoom(t);
    await fail(500);
    await advance(3);
    if (reason === 'stalled') await tick(4000);
    if (reason === 'paused') await act(async () => players.at(-1).pause());
    await change('background');
    if (reason === 'expired') await tick(120001);
    if (reason === 'removed') hosts.pop();
    if (reason === 'changed setting') storage.set('bilitv.quality.live', '250');
    await change('active');
    if (reason === 'paused') {
      assert.equal(loads.length, 2);
      await act(async () => tree.root.findAllByType('Pressable')[0].props.onPress());
    }
    if (reason === 'new room') {
      assert.equal(loads[2].line, 2);
      await act(async () => tree.root.findByType(Player).props.play({ roomId: 8, title: 'Other' }));
    }
    assert.equal(loads.at(-1).line, 1);
    assert.equal(requests.at(-1), reason === 'changed setting' ? 250 : 10000);
  });
}

test('warm live return keeps Auto after a downgrade and probes the previous tier', async (t) => {
  const { requests, change, fail, advance } = await warmRoom(t, 0);
  await fail(500);
  await fail(1000);
  await advance(3);
  await change('background');
  await change('active');
  assert.deepEqual(requests, [10000, 10000, 250, 250]);
  await advance(45);
  assert.equal(requests[4], 10000);
  assert.equal(storage.get('bilitv.quality.live'), '0');
});

function liveSource(qn, host = 'primary') {
  return {
    live: {
      url: 'https://' + host + '.invalid/live.m3u8',
      qn,
      line: 1,
      lines: 2,
      format: 'fmp4',
      accept: [10000, 250, 150].map((qn) => ({ qn, label: String(qn) })),
    },
  };
}
async function liveFixture(t, fetchSource, preference = 10000, isBuffering = () => false, adapter) {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'], now: 100000 });
  storage.clear();
  storage.set('bilitv.quality.live', String(preference));
  t.mock.method(api, 'data', async () => ({ room_id: 42, live_status: 1 }));
  t.mock.method(api, 'roomOffline', async () => false);
  t.mock.method(api, 'signed', async () => ({}));
  const requests = [];
  t.mock.method(
    api,
    'playback',
    async (item, signal, q, compat, hosts = [], format, recentHost) => {
      requests.push({ q, hosts: [...hosts], signal, format, recentHost });
      return fetchSource(requests.length, signal);
    },
  );
  const loads = [];
  const deadlines = [];
  const adapt = require('../src/media/adaptive');
  t.mock.method(adapt, 'attachAdaptive', async (v, source, _qn, _at, register) => {
    if (adapter) register(adapter);
    loads.push(source.live.qn);
    deadlines.push(source.live.startupDeadline);
    v.readyState = 4;
    return { options: [], player: { isBuffering } };
  });
  const tree = await mount(Player, {
    item: { roomId: 42, title: 'Room' },
    s: 1,
    close() {},
    play() {},
  });
  t.after(() => unmount(tree));
  const first = players.at(-1);
  const step = async (seconds) => {
    await act(async () => {
      for (let i = 0; i < seconds; i++) {
        if (!first.paused) first.currentTime++;
        first.dispatchEvent(new Event('timeupdate'));
        t.mock.timers.tick(1000);
      }
    });
  };
  return { first, loads, deadlines, requests, step, tree };
}

test('Back closes the live menu first and starts shutdown before the surface unmounts', async (t) => {
  const { first, requests, tree } = await liveFixture(t, () => liveSource(10000));
  const release = t.mock.method(first, 'deinitialize');
  const pause = t.mock.method(first, 'pause');
  const surface = tree.root.findByType('Surface');
  await act(async () => surface.props.onSurfaceViewCreated('live'));
  const back = events.listeners('hardwareBackPress').at(-1);
  await act(async () => events.emit('remote', { eventType: 'up', eventKeyAction: 0 }));
  await act(async () => {
    assert.equal(back(), true);
  });
  assert.equal(release.mock.callCount(), 0);
  assert.equal(requests.at(-1).signal.aborted, false);
  await act(async () => {
    assert.equal(back(), false);
  });
  assert.equal(pause.mock.callCount(), 1);
  assert.equal(release.mock.callCount(), 1);
  assert.equal(requests.at(-1).signal.aborted, true);
  await act(async () => {
    surface.props.onSurfaceViewDestroyed('live');
    back();
  });
  await unmount(tree);
  assert.equal(pause.mock.callCount(), 1);
  assert.equal(release.mock.callCount(), 1);
});

test('Home can still take over a live adapter draining after Back', async (t) => {
  const { pendingMediaRelease, releaseForBackground } = require('../src/media/lifetime');
  let finish;
  const drain = new Promise((resolve) => (finish = resolve));
  const destroy = t.mock.fn(() => drain);
  const { first, tree } = await liveFixture(
    t,
    () => liveSource(10000),
    10000,
    () => false,
    { destroy },
  );
  const sync = t.mock.method(first, 'deinitializeSync');
  const asyncRelease = t.mock.method(first, 'deinitialize');
  try {
    await act(async () => {
      events.listeners('hardwareBackPress').at(-1)();
      assert.equal(destroy.mock.callCount(), 1);
      releaseForBackground();
    });
  } finally {
    finish();
    await pendingMediaRelease();
  }
  await unmount(tree);
  assert.equal(destroy.mock.callCount(), 1);
  assert.equal(sync.mock.callCount(), 1);
  assert.equal(asyncRelease.mock.callCount(), 0);
});

async function mediaError(player) {
  await act(async () => {
    player.error = { code: 3 };
    player.dispatchEvent(new Event('error'));
  });
}

function firstRange(start = 10.028, end = 12) {
  return { length: 1, start: () => start, end: () => end };
}

function initialPositions(t) {
  const { PlaybackVideo } = require('../src/media/playbackVideo');
  const play = PlaybackVideo.prototype.play;
  const starts = [];
  t.mock.method(PlaybackVideo.prototype, 'play', function () {
    this.readyState = 1;
    this.buffered = firstRange();
    this.currentTime = 10.006;
    starts.push(this.currentTime);
    return play.call(this);
  });
  return starts;
}

test('only a fresh live fMP4 start joins the first playable range', async (t) => {
  const starts = initialPositions(t);
  const { first } = await liveFixture(t, () => liveSource(250), 250);
  assert.deepEqual(starts, [10.028]);
  first.currentTime = 0;
  first.currentTime = 10.006;
  assert.equal(first.currentTime, 10.006);
  await mediaError(first);
  await act(async () => t.mock.timers.tick(500));
  assert.deepEqual(starts, [10.028, 10.006]);
});

test('live transport streams keep the requested position', async (t) => {
  const starts = initialPositions(t);
  await liveFixture(t, () => {
    const source = liveSource(250);
    source.live.format = 'ts';
    return source;
  });
  assert.deepEqual(starts, [10.006]);
});

test('playing disarms an unused live position hint', async (t) => {
  const { first } = await liveFixture(t, () => liveSource(250), 250);
  first.readyState = 1;
  first.buffered = firstRange();
  first.currentTime = 10.006;
  assert.equal(first.currentTime, 10.006);
});

test('the initial range hint is optional, bounded and consumed even on failure', () => {
  const { PlaybackVideo } = require('../src/media/playbackVideo');
  for (const [override, value, expected] of [
    [{}, 10.006, 10.028],
    [{}, NaN, NaN],
    [{}, -1, -1],
    [{ alignLiveStart: false }, 10.006, 10.006],
    [{ currentTime: 2 }, 10.006, 10.006],
    [{ readyState: 2 }, 10.006, 10.006],
    [{ seeking: true }, 10.006, 10.006],
    [{ buffered: null }, 10.006, 10.006],
    [{ buffered: { length: 0 } }, 10.006, 10.006],
    [{ buffered: { ...firstRange(), length: 2 } }, 10.006, 10.006],
    [{ buffered: firstRange(10.2) }, 10.006, 10.006],
    [{ buffered: firstRange(10.01, 10.02) }, 10.006, 10.006],
    [{ buffered: firstRange(10.01, Infinity) }, 10.006, 10.006],
    [{ buffered: firstRange(NaN) }, 10.006, 10.006],
    [{ buffered: firstRange(0.02) }, 0, 0],
    [{}, 10.03, 10.03],
    [
      {
        buffered: {
          ...firstRange(),
          start() {
            throw Error('Detached');
          },
        },
      },
      10.006,
      10.006,
    ],
  ]) {
    const v = new PlaybackVideo();
    Object.assign(v, { readyState: 1, buffered: firstRange() }, override);
    v.alignLiveStart = override.alignLiveStart ?? true;
    v.currentTime = value;
    assert.equal(v.currentTime, expected);
    v.buffered = firstRange(11.02);
    v.currentTime = 11;
    assert.equal(v.currentTime, 11);
  }
});

test('the lowest live tier renews once and reports a repeated media error accurately', async (t) => {
  const { first, requests, tree } = await liveFixture(t, (n) => {
    const source = liveSource(250, n === 1 ? 'a' : 'b');
    source.live.accept = [{ qn: 250, label: '250' }];
    return source;
  });
  const tick = (ms) => act(async () => t.mock.timers.tick(ms));
  await mediaError(first);
  await tick(499);
  assert.equal(requests.length, 1);
  await tick(1);
  assert.equal(requests.length, 2);
  assert.equal(requests[1].q, 250);
  assert.equal(requests[1].format, 'ts');
  assert.deepEqual(requests[1].hosts, ['a.invalid']);
  const second = players.at(-1);
  assert.notEqual(second, first);
  assert.equal(first.active, false);
  await mediaError(first);
  assert.equal(second.active, true);
  await mediaError(second);
  assert.match(JSON.stringify(tree.toJSON()), /音视频播放失败/);
  assert.doesNotMatch(JSON.stringify(tree.toJSON()), /播放超时/);
  await tick(60000);
  assert.equal(requests.length, 2);
  assert.equal(second.active, false);
  assert.equal(storage.get('bilitv.quality.live'), '10000');
  const retry = tree.root
    .findAllByType('Pressable')
    .find((el) => el.findAllByType('Text').some((label) => label.children.includes('重试')));
  await act(async () => retry.props.onPress());
  assert.equal(requests.length, 3);
  assert.equal(requests[2].q, 10000);
  assert.equal(requests[2].format, 'fmp4');
  assert.deepEqual(requests[2].hosts, []);
});
test('an unrecoverable direct media error leaves a clear retry action', async (t) => {
  appFixture(t);
  const tree = await mount(Player, {
    item: { title: 'Sample', directUrl: 'https://example.invalid/sample.mp4' },
    s: 1,
    close() {},
    play() {},
  });
  t.after(() => unmount(tree));
  await mediaError(players.at(-1));
  const ui = JSON.stringify(tree.toJSON());
  assert.match(ui, /音视频播放失败/);
  assert.match(ui, /重试/);
});
test('a lower or failed live probe never replaces the active player, and probes back off', async (t) => {
  const { first, loads, requests, step, tree } = await liveFixture(t, (n) => {
    if (n === 3) throw Error('Temporary failure');
    return liveSource(250);
  });
  await step(45);
  assert.equal(requests.length, 2);
  assert.equal(players.at(-1), first);
  assert.deepEqual(loads, [250]);
  assert.deepEqual(
    requests.map((x) => x.q),
    [10000, 10000],
  );
  await step(89);
  assert.equal(requests.length, 2);
  await step(1);
  assert.equal(requests.length, 3);
  await step(100);
  assert.deepEqual(loads, [250]);
  assert.equal(first.active, true);
  assert.equal(storage.get('bilitv.quality.live'), '10000');
  await act(async () => first.pause());
  assert.doesNotMatch(JSON.stringify(tree.toJSON()), /预览进度| \/ 0:00/);
});
test('the first confirmed higher tier reuses the probed source exactly once', async (t) => {
  const { first, loads, requests, step } = await liveFixture(t, (n) =>
    liveSource(n === 1 ? 250 : 10000),
  );
  await step(45);
  assert.deepEqual(loads, [250, 10000]);
  assert.equal(first.active, false);
  assert.equal(requests.length, 2);
  assert.equal(requests[1].q, 10000);
  assert.equal(players.filter((p) => p.active).length, 1);
});
test('a delayed upgrade probe cannot unpause playback or override an explicit pause', async (t) => {
  let complete;
  const { first, loads, step, requests } = await liveFixture(t, (n) =>
    n === 1
      ? liveSource(250)
      : new Promise((resolve) => {
          complete = resolve;
        }),
  );
  await step(45);
  await act(async () => first.pause());
  await act(async () => complete(liveSource(10000)));
  await step(100);
  assert.equal(requests.length, 2);
  assert.equal(players.at(-1), first);
  assert.equal(first.paused, true);
  assert.deepEqual(loads, [250]);
});
test('a live end checks the room and releases media instead of running VOD end policy', async (t) => {
  const { first, tree, requests } = await liveFixture(t, (n) => {
    if (n > 1) throw new api.LiveEnded();
    return liveSource(250);
  });
  await act(async () => first.dispatchEvent(new Event('ended')));
  await act(async () => t.mock.timers.tick(1100));
  assert.equal(requests.length, 2);
  assert.match(JSON.stringify(tree.toJSON()), /已下播|未开播/);
  assert.doesNotMatch(JSON.stringify(tree.toJSON()), /播放完毕/);
  assert.equal(players.filter((p) => p.active).length, 0);
});

test('room state can end a moving feed and a failed status check leaves playback alone', async (t) => {
  const { first, step, tree } = await liveFixture(t, () => liveSource(250), 0);
  api.roomOffline.mock.mockImplementationOnce(async () => {
    throw Error('No status');
  });
  api.roomOffline.mock.mockImplementationOnce(async () => true, 1);
  await step(30);
  assert.equal(first.active, true);
  await step(30);
  assert.equal(first.active, false);
  assert.match(JSON.stringify(tree.toJSON()), /已下播/);
  assert.equal(api.roomOffline.mock.callCount(), 2);
  await step(60);
  assert.equal(api.roomOffline.mock.callCount(), 2);
});
test('a pending upgrade is aborted on exit and a late response cannot create a player', async (t) => {
  let finish;
  const { first, step, requests, tree } = await liveFixture(t, (n) =>
    n === 1
      ? liveSource(250)
      : new Promise((done) => {
          finish = done;
        }),
  );
  await step(45);
  const count = players.length;
  await unmount(tree);
  assert.equal(requests.at(-1).signal.aborted, true);
  await act(async () => finish(liveSource(10000)));
  assert.equal(first.active, false);
  assert.equal(players.length, count);
});
test('a live startup that never reaches a frame rotates within 13 seconds', async (t) => {
  const { requests, deadlines } = await liveFixture(t, () => liveSource(250), 0);
  await act(async () => t.mock.timers.tick(12000));
  await act(async () => t.mock.timers.tick(600));
  assert.equal(requests.length, 2);
  assert.deepEqual(requests[1].hosts, ['primary.invalid']);
  assert.equal(storage.get('bilitv.quality.live'), '0');
  await act(async () => t.mock.timers.tick(12000));
  await act(async () => t.mock.timers.tick(1000));
  assert.equal(deadlines[2], 135000, 'limit a late third attempt to the remaining room budget');
});

test('live startup shares a 35 second limit across hosts and tries TS before giving up', async (t) => {
  const { requests, tree, deadlines } = await liveFixture(t, (n) => liveSource(10000, 'edge' + n));
  const tick = (ms) => act(async () => t.mock.timers.tick(ms));
  for (let i = 0; i < 70; i++) await tick(500);
  assert.deepEqual(
    requests.map(({ format }) => format),
    ['fmp4', 'fmp4', 'ts'],
  );
  assert.equal(requests[2].q, 250);
  assert.equal(deadlines[0], 112000, 'allow 12 seconds on the initial line');
  assert.ok(deadlines[2] <= 135000, 'the last line cannot exceed the common deadline');
  assert.equal(requests[2].signal.aborted, true);
  assert.equal(players.filter((p) => p.active).length, 0);
  assert.match(JSON.stringify(tree.toJSON()), /播放超时/);
  await tick(60000);
  assert.equal(requests.length, 3);
  const retry = tree.root
    .findAllByType('Pressable')
    .find((el) => el.findAllByType('Text').some((label) => label.children.includes('重试')));
  await act(async () => retry.props.onPress());
  assert.equal(requests.length, 4);
  assert.equal(requests[3].format, 'fmp4');
  assert.equal(requests[3].q, 10000);
  assert.equal(deadlines[3], Date.now() + 12000, 'manual retry starts a new window');
  await tick(2000);
  assert.equal(players.at(-1).active, true);
});
test('a live service restriction stops automatic retries', async (t) => {
  const { requests, tree } = await liveFixture(t, () => {
    throw Error('哔哩哔哩返回 HTTP 412');
  });
  await act(async () => t.mock.timers.tick(13000));
  assert.equal(requests.length, 1);
  assert.equal(players.at(-1).active, false);
  assert.match(JSON.stringify(tree.toJSON()), /HTTP 412/);
});

test('DLNA coalesces SetURI plus Play but immediately accepts the same URI after Stop', (t) => {
  const { CastController } = require('../cast/castController');
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 12345 });
  const sink = new CastController(),
    actions = [];
  sink.onIntent((e) => actions.push(e.type));
  const arg = {
    peer: '192.168.1.5',
    uri: 'http://192.168.1.5:9999/synthetic.mp4',
    title: 'Demo',
    format: 'mp4',
  };
  const send = (name) => sink.handleDlnaAction(name, arg);
  send('SetAVTransportURI');
  send('Play');
  send('SetAVTransportURI');
  sink.activeKey = 2;
  sink.reportState({ playState: 'playing' });
  sink.reportProgress({ duration: 56, position: 9 });
  assert.equal(sink.handleDlnaAction('Stop', { peer: '192.168.1.6' }), '');
  assert.match(send('GetPositionInfo'), /<RelTime>0:00:09/);
  send('Stop');
  assert.equal(sink.activeKey, undefined);
  assert.equal(sink.status.activeContent, null);
  assert.match(send('GetTransportInfo'), /NO_MEDIA_PRESENT/);
  assert.match(send('GetPositionInfo'), /<RelTime>0:00:00/);
  assert.match(send('GetPositionInfo'), /<TrackDuration>0:00:00/);
  send('SetAVTransportURI');
  send('Play');
  assert.deepEqual(actions, ['playDirectUrl', 'stop', 'playDirectUrl']);
  sink.reportState({ playState: 'stop' });
  send('SetAVTransportURI');
  assert.equal(actions.length, 4);
  sink.reset();
  assert.equal(sink.dlnaPeer, undefined);
  assert.equal(sink.dlnaTitle, '');
});
test('local playback never updates the transport state of a cast sender', async (t) => {
  appFixture(t);
  const { cast } = require('../cast/receiver');
  cast.reset();
  const tree = await mount(Player, {
    item: { id: 'BV1234567890', title: 'Local' },
    s: 1,
    play() {},
    close() {},
  });
  t.after(() => unmount(tree));
  const media = players.at(-1);
  await act(async () => media.pause());
  assert.equal(cast.status.playState, 'idle');
  await act(async () => media.dispatchEvent(new Event('ended')));
  assert.equal(cast.status.playState, 'idle');
});

test('live categories use the public directory and limit both levels to a TV page', async (t) => {
  const { listVideos } = require('../libraryApi');
  const signal = new AbortController().signal;
  const groups = Array.from({ length: 7 }, (_, i) => ({
    id: i + 1,
    name: 'Group ' + i,
    list: Array.from({ length: 9 }, (_, j) => ({ id: String(j + 101), name: 'Area ' + j })),
  }));
  t.mock.method(api, 'data', async (path, p, signal, host) => {
    assert.equal(host, api.LIVE);
    assert.equal(path, '/room/v1/Area/getList');
    return { data: groups };
  });
  const rows = (v, p) => listVideos(v, p, 6, null, signal, 'guest');
  const top = await rows({ kind: 'liveAreas' }, 1);
  assert.equal(top.rows.length, 6);
  assert.equal(top.more, true);
  const sub = await rows(top.rows[2].target, 2);
  assert.equal(sub.rows.length, 3);
  assert.equal(sub.more, false);
  assert.deepEqual(sub.rows[0].target, { kind: 'liveArea', mid: 3, id: 107, title: 'Area 6' });
});
test('series and room search accept grouped results and preserve empty or restricted responses', async (t) => {
  const { listVideos } = require('../libraryApi');
  const search = async (kind, category) =>
    listVideos(
      { kind, term: 'fixture', category },
      1,
      6,
      null,
      new AbortController().signal,
      'guest',
    );
  const results = [
    {
      result: [
        {
          result_type: 'media_bangumi',
          data: [
            {
              title: '<em>Test</em>',
              goto_url: 'https://www.bilibili.com/bangumi/play/ss82',
              cover: '//image.invalid/test.jpg',
            },
          ],
        },
      ],
    },
    { result: { live_room: [{ room_id: 51, title: '<em>Test</em>' }] } },
    { result: [] },
  ];
  t.mock.method(api, 'signed', async (path) => {
    assert.equal(path, '/x/web-interface/wbi/search/type');
    if (!results.length) throw Error('哔哩哔哩返回 HTTP 412');
    return results.shift();
  });
  const series = await search('search', 'series');
  assert.equal(series.rows[0].seasonId, 82);
  assert.equal(series.rows[0].title, 'Test');
  assert.equal(series.rows[0].image, 'https://image.invalid/test.jpg');
  assert.equal((await search('liveSearch')).rows[0].roomId, 51);
  assert.deepEqual((await search('liveSearch')).rows, []);
  await assert.rejects(search('liveSearch'), /412/);
  assert.equal(api.signed.mock.callCount(), 4);
  const { statusMessage } = require('../presentation');
  assert.match(statusMessage('哔哩哔哩返回 HTTP 412', 'zh'), /稍后/);
  assert.match(statusMessage('哔哩哔哩返回 -352', 'en'), /later/);
});

test('area listings use the public room directory and carry both area identifiers', async (t) => {
  const { listVideos } = require('../libraryApi');
  t.mock.method(api, 'data', async (path, params, signal, host) => {
    assert.equal(path, '/room/v3/area/getRoomList');
    assert.deepEqual(params, {
      parent_area_id: 2,
      area_id: 51,
      page: 3,
      page_size: 6,
      sort_type: 'online',
    });
    assert.equal(host, api.LIVE);
    return { list: [{ roomid: 16, title: 'Match', user_cover: '//image.invalid/stream.jpg' }] };
  });
  const page = await listVideos(
    { kind: 'liveArea', mid: 2, id: 51 },
    3,
    6,
    null,
    new AbortController().signal,
    'guest',
  );
  assert.equal(page.rows[0].roomId, 16);
  assert.equal(page.more, false);
});
test('entering a public live room link opens the room directly without keyword search', async (t) => {
  appFixture(t);
  const tree = await mount(rn.App, {});
  t.after(() => unmount(tree));
  const { default: Library, Search } = require('../Library');
  await act(async () => tree.root.findByType(Library).props.open('liveSearch'));
  await act(async () =>
    tree.root.findByType(Search).props.open('https://live.bilibili.com/1234?from=test', 'live'),
  );
  const item = tree.root.findByType(Player).props.item;
  assert.equal(item.roomId, 1234);
  assert.equal(item.title, '直播');
});

test('adaptive loading stops after disposal and cast segment timeouts tolerate slow senders', async (t) => {
  const engine = require('../src/media/engine');
  const { attachAdaptive } = require('../src/media/adaptive');
  let stalled,
    disposals = 0,
    loads = 0;
  const configs = [];
  const filters = [];
  const startupRequests = [];
  const listeners = new Set();
  let duringLoad;
  const abortNetwork = t.mock.fn();
  const retryConfig = () => ({
    headers: {},
    retryParameters: {
      maxAttempts: 2,
      connectionTimeout: 4000,
      stallTimeout: 4500,
      timeout: 5000,
      baseDelay: 1000,
      fuzzFactor: 0.5,
    },
  });
  class Adapter {
    async attach(media) {
      if (media.wait)
        await new Promise((done) => {
          stalled = done;
        });
    }
    configure(c) {
      configs.push(c);
    }
    getNetworkingEngine() {
      return {
        destroy: abortNetwork,
        registerRequestFilter: (filter) => filters.push(filter),
        addEventListener: (name, fn) => {
          assert.equal(name, 'retry');
          listeners.add(fn);
        },
        removeEventListener: (name, fn) => {
          assert.equal(name, 'retry');
          assert.ok(listeners.delete(fn));
        },
      };
    }
    addEventListener() {}
    getVariantTracks() {
      return [];
    }
    async load(url) {
      loads++;
      const requests = [{ ...retryConfig(), uris: [url] }, retryConfig()];
      requests.forEach((req, type) => filters.at(-1)(type, req));
      startupRequests.push(requests);
      await duringLoad?.(requests, url);
    }
    async destroy() {
      disposals++;
    }
  }
  t.mock.method(engine, 'loadEngine', () => ({
    Player: Adapter,
    net: { NetworkingEngine: { RequestType: { MANIFEST: 0, SEGMENT: 1 } } },
  }));
  const source = { manifest: { url: 'https://example.invalid/sample.m3u8', format: 'hls' } };
  let resource;
  const start = (media, offer) =>
    attachAdaptive(
      media,
      offer,
      0,
      0,
      (r) => {
        resource = r;
      },
      () => {},
    );
  const pending = start({ wait: true }, source);
  await resource.destroy();
  await resource.destroy();
  stalled();
  await assert.rejects(pending, /canceled/i);
  assert.equal(disposals, 1);
  assert.equal(loads, 0);
  assert.equal(global.gmedia, null);
  await start({}, source);
  const retry = configs.at(-1).streaming.retryParameters;
  assert.equal(configs.at(-1).manifest.retryParameters.timeout, undefined);
  assert.ok(configs.at(-1).streaming.bufferingGoal <= 12);
  assert.equal(configs.at(-1).streaming.rebufferingGoal, 2);
  assert.ok(retry.stallTimeout > 16000);
  assert.ok(retry.connectionTimeout > 16000);
  assert.ok(retry.timeout >= retry.stallTimeout);
  assert.ok(retry.maxAttempts <= 3);
  await resource.destroy();
  await start({}, liveSource(250));
  const playlist = configs.at(-1).manifest.retryParameters;
  assert.equal(playlist.maxAttempts, 2);
  assert.ok(playlist.timeout * playlist.maxAttempts + 1500 < 12000);
  assert.ok(playlist.connectionTimeout > 0 && playlist.connectionTimeout <= playlist.timeout);
  assert.ok(playlist.stallTimeout > 0 && playlist.stallTimeout <= playlist.timeout);
  assert.ok((configs.at(-1).streaming.retryParameters?.stallTimeout || 10000) <= 10000);
  assert.ok(configs.at(-1).streaming.bufferingGoal <= 8);
  assert.ok(configs.at(-1).streaming.bufferBehind <= 4);
  assert.equal(configs.at(-1).streaming.segmentPrefetchLimit, 0);
  assert.equal(configs.at(-1).manifest.hls, undefined);
  await resource.destroy();
  await t.test('only original-tier fMP4 rooms prefetch the next live segment', async () => {
    const original = liveSource(10000);
    const ts = liveSource(10000);
    ts.live.format = 'ts';
    for (const [offer, limit] of [
      [source, 0],
      [ts, 0],
      [liveSource(400), 0],
      [original, 2],
    ]) {
      await start({}, offer);
      const { streaming, manifest } = configs.at(-1);
      assert.equal(streaming.segmentPrefetchLimit, limit);
      assert.equal(streaming.safeSeekOffset, undefined);
      assert.equal(manifest.hls, undefined);
      await resource.destroy();
    }
    original.live.recovering = true;
    await start({}, original);
    assert.equal(configs.at(-1).streaming.segmentPrefetchLimit, 2);
    assert.equal(configs.at(-1).manifest.hls.liveSegmentsDelay, 5);
    await resource.destroy();
  });
  const retrySource = liveSource(250);
  retrySource.live.recovering = true;
  await start({}, retrySource);
  assert.equal(configs.at(-1).manifest.hls.liveSegmentsDelay, 5);
  assert.equal(configs.at(-1).streaming.safeSeekOffset, 1);
  assert.equal(configs.at(-1).streaming.lowLatencyMode, false);
  await resource.destroy();
  assert.equal(global.gmedia, null);
  t.mock.timers.enable({ apis: ['Date'], now: 200000 });
  const prior = retryConfig().retryParameters;
  assert.ok(startupRequests.flat().every((request) => request.retryParameters.timeout === 5000));
  for (const hasUntriedLine of [true, false]) {
    const source = liveSource(10000);
    source.live.startupDeadline = Date.now() + 12000;
    source.live.hasUntriedLine = hasUntriedLine;
    duringLoad = ([manifest, segment], url) => {
      const emit = (code, ...data) => {
        for (const listener of listeners) listener({ error: { code, data } });
      };
      const other = { ...retryConfig(), uris: [url + '?variant'] };
      filters.at(-1)(0, other);
      emit(1001, url, 503);
      emit(1003, url, 1);
      emit(1003, other.uris[0], 0);
      emit(1003);
      assert.deepEqual(manifest.retryParameters, prior);
      emit(1003, url, 0);
      assert.deepEqual(manifest.retryParameters, {
        ...prior,
        connectionTimeout: hasUntriedLine ? 1500 : prior.connectionTimeout,
      });
      assert.deepEqual(other.retryParameters, prior);
      assert.deepEqual(segment.retryParameters, prior);
    };
    await start({}, source);
    assert.equal(listeners.size, 0);
    const refresh = retryConfig();
    filters.at(-1)(0, refresh);
    assert.deepEqual(refresh.retryParameters, prior);
    await resource.destroy();
    duringLoad = () => {
      throw Error('Failed to load');
    };
    await assert.rejects(start({}, source), /Failed to load/);
    assert.equal(listeners.size, 0);
    await resource.destroy();
  }
  duringLoad = undefined;
  await t.test('a stale backup gets one short connection only until load completes', async () => {
    for (const hasUntriedLine of [true, false]) {
      const attempt = liveSource(10000);
      Object.assign(attempt.live, {
        line: 2,
        resumingBackup: true,
        hasUntriedLine,
        startupDeadline: Date.now() + 12000,
      });
      await start({}, attempt);
      const initial = hasUntriedLine
        ? { ...prior, maxAttempts: 1, connectionTimeout: 2500 }
        : prior;
      for (const [type, req] of startupRequests.at(-1).entries()) {
        assert.deepEqual(req.retryParameters, initial);
        const later = retryConfig();
        filters.at(-1)(type, later);
        assert.deepEqual(later.retryParameters, prior);
      }
      await resource.destroy();
    }
  });
  for (const [ms, attempts] of [
    [12000, 2],
    [10400, 2],
    [9750, 2],
    [9749, 1],
    [3750, 1],
    [180, 1],
  ]) {
    const attempt = liveSource(250);
    attempt.live.startupDeadline = Date.now() + ms;
    await start({}, attempt);
    const [manifest, segment] = startupRequests.at(-1);
    const params = manifest.retryParameters;
    const wait = params.baseDelay * (1 + params.fuzzFactor) * (params.maxAttempts - 1);
    assert.equal(params.maxAttempts, attempts);
    assert.ok(params.maxAttempts * params.timeout + wait < ms, 'fit the remaining startup window');
    assert.ok(params.connectionTimeout > 0 && params.connectionTimeout <= params.timeout);
    assert.ok(params.stallTimeout > 0 && params.stallTimeout <= params.timeout);
    if (ms === 12000) assert.deepEqual(params, prior);
    assert.deepEqual(segment.retryParameters, prior);
    const refresh = retryConfig();
    filters.at(-1)(0, refresh);
    assert.deepEqual(refresh.retryParameters, prior, 'leave later playlist refreshes alone');
    await resource.destroy();
  }
  assert.equal(abortNetwork.mock.callCount(), 0, 'normal cleanup belongs to the player');
  await t.test('cancel in-flight requests even if destroy waits for load', async () => {
    const live = liveSource(10000);
    live.live.hasUntriedLine = true;
    for (const offer of [source, live]) {
      const before = disposals;
      const calls = abortNetwork.mock.callCount();
      const loading = Promise.withResolvers();
      const response = Promise.withResolvers();
      duringLoad = () => {
        loading.resolve();
        return response.promise;
      };
      abortNetwork.mock.mockImplementation(async () => response.reject(Error('Aborted request')));
      const pending = start({}, offer);
      await loading.promise;
      const stopped = assert.rejects(pending, /Aborted request/);
      await Promise.all([resource.destroy(), resource.destroy()]);
      assert.equal(abortNetwork.mock.callCount(), calls + 1);
      await stopped;
      assert.equal(disposals, before + 1);
      assert.equal(listeners.size, 0);
      assert.equal(global.gmedia, null);
    }
  });
  await t.test('a network teardown error cannot skip player destruction', async () => {
    const before = disposals;
    const loading = Promise.withResolvers();
    const response = Promise.withResolvers();
    duringLoad = () => {
      loading.resolve();
      return response.promise;
    };
    abortNetwork.mock.mockImplementation(() => {
      response.resolve();
      throw Error('Network teardown');
    });
    const pending = start({}, source);
    await loading.promise;
    await Promise.all([
      assert.rejects(resource.destroy(), /Network teardown/),
      assert.rejects(pending, /canceled/i),
    ]);
    assert.equal(disposals, before + 1);
    assert.equal(global.gmedia, null);
  });
});

test('observed drops never go backwards on transient zero counters or decoder replacement', () => {
  const { FrameTally, sourceRate } = require('../src/media/statistics');
  const tally = new FrameTally();
  const update = (totalVideoFrames, droppedVideoFrames) =>
    tally.sample({ totalVideoFrames, droppedVideoFrames });
  assert.equal(update(0, 0), undefined);
  assert.equal(update(400, 0), 0);
  assert.equal(update(900, 19), 19);
  assert.equal(update(0, 0), 19);
  assert.equal(update(1400, 19), 19);
  assert.equal(update(1600, 0), 19);
  assert.equal(update(30, 2), 21);
  tally.nextStream();
  assert.equal(update(90, 3), 24);
  assert.equal(update(90, 900), 24);
  assert.equal(sourceRate('60000/1001'), 59.94);
  assert.equal(sourceRate('24/0'), undefined);
  assert.equal(sourceRate('NaN'), undefined);
  assert.equal(sourceRate(0), undefined);
});
test('live controls never present the on-demand scrubber or a zero duration', async (t) => {
  const { tree, step } = await liveFixture(t, () => liveSource(250), 0);
  await step(3);
  await act(async () => events.emit('remote', { eventType: 'up', eventKeyAction: 0 }));
  const texts = tree.root
    .findAllByType('Text')
    .map((v) => v.children.filter((s) => typeof s === 'string').join(''))
    .join('\n');
  assert.match(texts, /0:03/);
  assert.doesNotMatch(texts, /\/ 0:00|预览进度/);
});

test('only closely spaced MP4 seeks temporarily reduce high-rate read-ahead', () => {
  const { Mp4ReadAhead } = require('../src/media/progressive');
  const mib = 1024 * 1024;
  function repeated(bytes, duration) {
    const policy = new Mp4ReadAhead(bytes, duration);
    assert.equal(policy.seconds(0), 10);
    policy.seek(0);
    assert.equal(policy.seconds(2000), 10, 'leave a single seek alone');
    policy.seek(5000);
    return policy.seconds(8000);
  }
  assert.equal(repeated(36 * mib, 56), 10);
  assert.equal(repeated(70 * mib, 56), 8);
  assert.equal(repeated(94 * mib, 56), 6);
  assert.equal(repeated(210 * mib, 56), 6);
  for (const bad of [NaN, Infinity, 0, -1]) {
    assert.equal(repeated(bad, 56), 10);
    assert.equal(repeated(94 * mib, bad), 10);
  }
  const policy = new Mp4ReadAhead(94 * mib, 56);
  policy.seek(1000);
  policy.seek(13000);
  assert.equal(policy.seconds(13000), 10);
  policy.seek(14200);
  assert.equal(policy.seconds(15000), 6);
  assert.equal(policy.seconds(14000), 10, 'a clock reset favors extra buffering');
  assert.equal(policy.seconds(24200), 10, 'restore the full window during steady playback');
});

async function exerciseProgressiveCast(t, mode) {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { mocks } = require('./tv.cjs');
  const native = mocks['@amazon-devices/react-native-w3cmedia'];
  const mp4 = require('mp4box');
  const { attachProgressive } = require('../src/media/progressive');
  const oldSource = native.MediaSource,
    oldHttp = global.XMLHttpRequest;
  t.after(() => {
    native.MediaSource = oldSource;
    global.XMLHttpRequest = oldHttp;
  });
  const media = new EventTarget();
  media.currentTime = 36;
  // Vega holds each MediaSource until assigning its blob URL to the video.
  const registered = new Map();
  const blob = 'blob:///1?offset=0&size=0';
  const revoked = [];
  t.mock.method(URL, 'createObjectURL', (source) => {
    assert.equal(registered.get(blob), source);
    return blob;
  });
  t.mock.method(URL, 'revokeObjectURL', (url) => revoked.push(url));
  Object.defineProperty(media, 'src', {
    set(url) {
      this.srcObject = registered.get(url);
      registered.delete(url);
    },
  });
  media.removeAttribute = (name) => assert.equal(name, 'src');
  media.load = () => {
    media.srcObject = null;
  };
  const removals = [];
  function makeBuffer(kind) {
    const track = new EventTarget();
    track.buffered = { length: 1, start: () => 30, end: () => 38 };
    track.updating = false;
    track.appendBuffer = () => {};
    track.remove = (start, end) => {
      assert.equal(track.updating, false);
      removals.push([kind, start, end]);
      track.updating = true;
    };
    return track;
  }
  const buffer = makeBuffer('video');
  const audio = makeBuffer('audio');
  native.MediaSource = class extends EventTarget {
    constructor() {
      super();
      registered.set(blob, this);
    }
    static isTypeSupported() {
      return true;
    }
    addSourceBuffer(mime) {
      return mime.startsWith('video') ? buffer : audio;
    }
  };
  const ranges = [],
    targets = [],
    failures = [];
  let outstanding;
  global.XMLHttpRequest = class {
    status = 206;
    open() {}
    setRequestHeader(key, val) {
      if (key === 'Range') this.range = val;
    }
    getResponseHeader() {
      return 'bytes ' + this.offset + '-' + (this.offset + 7) + '/99999';
    }
    complete() {
      this.response = new ArrayBuffer(8);
      this.onload();
    }
    send() {
      this.offset = Number(this.range.match(/=(\d+)/)[1]);
      ranges.push(this.offset);
      if (ranges.length === 1) this.complete();
      else outstanding = this;
    }
    abort() {
      this.onabort();
    }
  };
  const segments = [],
    releases = [];
  const reader = {
    releaseUsedSamples(id, sample) {
      releases.push([id, sample]);
    },
    setSegmentOptions(id, track, options) {
      segments.push([id, options.nbSamples]);
    },
    unsetSegmentOptions(id) {
      segments.push([id, 0]);
    },
    initializeSegmentation() {
      return [];
    },
    start() {},
    stop() {},
    appendBuffer(data) {
      if (data.fileStart === 0)
        this.onReady({
          duration: 90,
          timescale: 1,
          audioTracks: [{ id: 2, codec: 'mp4a' }],
          videoTracks: [{ id: 1, codec: 'avc1', video: { width: 1280, height: 720 } }],
        });
      return data.fileStart + 8;
    },
    seek(target) {
      targets.push(target);
      return { offset: target === 4 ? 400 : 210, time: 2.1 };
    },
  };
  t.mock.method(mp4, 'createFile', () => reader);
  let release;
  const started = attachProgressive(
    media,
    'http://192.168.1.5/sample.mp4',
    (r) => {
      release = r;
    },
    (e) => failures.push(e),
  );
  media.srcObject.dispatchEvent(new Event('sourceopen'));
  await started;
  assert.equal(registered.size, 0);
  t.mock.timers.tick(1);
  assert.deepEqual(ranges, [0, 8]);
  reader.onSegment(1, {}, new ArrayBuffer(4), 960);
  // Only the first two seconds can help after a jump back to four seconds.
  buffer.buffered = {
    length: 3,
    start: (i) => [0, 30, 60][i],
    end: (i) => [2, 38, 63][i],
  };
  buffer.updating = true;
  for (const to of [8, 4]) {
    media.currentTime = to;
    media.dispatchEvent(new Event('seeking'));
  }
  outstanding.complete();
  await Promise.resolve();
  assert.deepEqual(removals, [], 'do not remove while an append is in progress');
  buffer.updating = false;
  buffer.dispatchEvent(new Event('updateend'));
  t.mock.timers.tick(500);
  const discarded = [
    ['video', 30, 63],
    ['audio', 30, 38],
  ];
  assert.deepEqual(removals, discarded, 'release abandoned future ranges on a backward seek');
  assert.deepEqual(ranges, [0, 8], 'do not request the new range until removal completes');
  buffer.buffered = { length: 1, start: () => 0, end: () => 2 };
  buffer.updating = false;
  buffer.dispatchEvent(new Event('updateend'));
  t.mock.timers.tick(200);
  assert.deepEqual(ranges, [0, 8], 'wait for the audio buffer as well');
  audio.buffered = { length: 0 };
  audio.updating = false;
  audio.dispatchEvent(new Event('updateend'));
  t.mock.timers.tick(100);
  assert.deepEqual(failures, []);
  assert.equal(targets.length, 2);
  assert.equal(targets[0], 4);
  assert.ok(
    targets[1] >= 2.1 && targets[1] < 2.101,
    'align interleaved tracks to the video keyframe',
  );
  assert.deepEqual(
    segments,
    [
      [1, 48],
      [2, 95],
      [1, 0],
      [1, 48],
      [2, 0],
      [2, 95],
    ],
    'discard unfinished fragments before a discontinuity',
  );
  assert.equal(ranges.at(-1), 210);
  reader.onSegment(1, {}, new ArrayBuffer(4), 144);
  assert.deepEqual(
    releases,
    [
      [1, 960],
      [1, 96],
      [1, 144],
    ],
    'release the first fragment after a backward seek',
  );
  audio.buffered = buffer.buffered = { length: 1, start: () => 30, end: () => 34 };
  media.currentTime = 55;
  media.dispatchEvent(new Event('seeking'));
  media.currentTime = 35;
  media.dispatchEvent(new Event('seeking'));
  await Promise.resolve();
  t.mock.timers.tick(20);
  assert.deepEqual(failures, []);
  audio.buffered = buffer.buffered = { length: 1, start: () => 32, end: () => 47 };
  const cap = ranges.length;
  outstanding.complete();
  await Promise.resolve();
  t.mock.timers.tick(500);
  assert.equal(ranges.length, cap, 'pause range reads with twelve seconds buffered');
  const seeks = targets.length;
  media.currentTime = 34;
  media.dispatchEvent(new Event('seeking'));
  t.mock.timers.tick(500);
  assert.equal(targets.length, seeks, 'keep the current cursor on an in-buffer seek');
  assert.deepEqual(removals, discarded, 'preserve the containing range on a buffered seek');
  media.currentTime = 4;
  media.dispatchEvent(new Event('seeking'));
  t.mock.timers.tick(200);
  assert.equal(audio.updating && buffer.updating, true);
  // Vega can still expose the old ranges until both remove operations finish.
  media.currentTime = 35;
  media.dispatchEvent(new Event('seeking'));
  function finishRemoval() {
    for (const track of [audio, buffer]) {
      track.buffered = { length: 0 };
      track.updating = false;
      track.dispatchEvent(new Event('updateend'));
    }
  }
  finishRemoval();
  t.mock.timers.tick(200);
  assert.equal(targets.length, seeks + 1, 'do not resume inside a range being discarded');
  assert.equal(targets.at(-1), 35);

  // The audio range can start earlier than video after independent eviction.
  // Keeping that long tail would stop prefetch before the first video request.
  const partialReads = ranges.length;
  audio.buffered = { length: 1, start: () => 20, end: () => 40 };
  buffer.buffered = { length: 1, start: () => 24, end: () => 40 };
  media.currentTime = 22;
  media.dispatchEvent(new Event('seeking'));
  await Promise.resolve();
  t.mock.timers.tick(500);
  assert.ok(buffer.updating);
  assert.ok(audio.updating, 'drop audio ahead of a missing video range');
  finishRemoval();
  t.mock.timers.tick(500);
  assert.ok(ranges.length > partialReads, 'refill video even if audio had a full reserve');

  // A seek into the first range needs a new reader. The old cursor is beyond
  // the second range and cannot supply the gap once playback reaches 33 s.
  audio.buffered = buffer.buffered = {
    length: 2,
    start: (i) => [30, 34][i],
    end: (i) => [33, 45][i],
  };
  const previous = targets.length;
  media.currentTime = 32;
  media.dispatchEvent(new Event('seeking'));
  await Promise.resolve();
  t.mock.timers.tick(200);
  assert.ok(audio.updating && buffer.updating, 'do not resume inside a disconnected older range');
  finishRemoval();
  t.mock.timers.tick(200);
  assert.equal(targets.length, previous + 1);
  assert.equal(targets.at(-1), 32);
  // Native video begins at 32.067 s after eviction. At 32.000 s the decoder
  // stays in seeking even though audio covers the requested timestamp.
  audio.buffered = { length: 1, start: () => 30.507, end: () => 46.613 };
  buffer.buffered = { length: 1, start: () => 32.067, end: () => 48.1 };
  media.currentTime = 32.067;
  media.dispatchEvent(new Event('seeking'));
  await Promise.resolve();
  t.mock.timers.tick(200);
  assert.equal(audio.updating || buffer.updating, false, 'retain data at the exact start');
  const inFlight = ranges.length;
  media.currentTime = 32;
  media.dispatchEvent(new Event('seeking'));
  await Promise.resolve();
  t.mock.timers.tick(200);
  assert.ok(audio.updating && buffer.updating, 'a gap of 67 ms still needs an earlier keyframe');
  finishRemoval();
  t.mock.timers.tick(200);
  assert.equal(targets.length, previous + 2);
  assert.ok(ranges.length > inFlight);
  const count = ranges.length;
  audio.updating = buffer.updating = true;
  const close = release.destroy(mode);
  assert.equal(release.destroy(), close);
  assert.deepEqual(revoked, [], 'the last writes finish before native release');
  audio.updating = false;
  audio.dispatchEvent(new Event('updateend'));
  await Promise.resolve();
  assert.ok(media.srcObject);
  buffer.updating = false;
  buffer.dispatchEvent(new Event('updateend'));
  await close;
  assert.deepEqual(revoked, [blob]);
  if (mode === 'deinitialize')
    assert.ok(media.srcObject, 'skip the synchronous reload when the player is being destroyed');
  else assert.equal(media.srcObject, null, 'detach before reusing the player');
  await Promise.resolve();
  t.mock.timers.tick(5000);
  assert.equal(ranges.length, count);
  assert.deepEqual(failures, []);
}

test('a progressive cast seeks to the newest target during an in-flight range, even behind the buffer', (t) =>
  exerciseProgressiveCast(t));

test('an exiting MP4 cast drains both track writes without resetting a retiring decoder', (t) =>
  exerciseProgressiveCast(t, 'deinitialize'));

test('a missing MP4 updateend skips synchronous detach and leaves no listener or URL', async (t) => {
  const { getEventListeners } = require('node:events');
  const { closeMp4Source } = require('../src/media/progressive');
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const calls = [];
  const warnings = t.mock.method(console, 'warn', () => {});
  const media = {
    removeAttribute: (name) => calls.push(name),
    load: () => calls.push('load'),
  };
  t.mock.method(URL, 'revokeObjectURL', (url) => calls.push(url));
  const buffer = new EventTarget();
  buffer.updating = true;
  const done = closeMp4Source(media, 'private', [buffer]);
  assert.equal(getEventListeners(buffer, 'updateend').length, 1);
  t.mock.timers.tick(499);
  assert.deepEqual(calls, []);
  t.mock.timers.tick(1);
  await done;
  assert.equal(getEventListeners(buffer, 'updateend').length, 0);
  buffer.updating = false;
  buffer.dispatchEvent(new Event('updateend'));
  assert.deepEqual(calls, ['private']);
  assert.deepEqual(
    warnings.mock.calls.map((c) => c.arguments.join(' ')),
    ['MP4 buffer release timeout'],
  );
  await closeMp4Source(media, 'idle', [buffer]);
  assert.deepEqual(calls, ['private', 'src', 'load', 'idle']);
});

test('a cached Continue Watching card resumes the latest saved time after backing out', async (t) => {
  appFixture(t);
  const { saveProgress } = require('../preferences');
  const { listVideos } = require('../libraryApi');
  const item = { id: 'BV1234567890', cid: 42, title: 'Episode' };
  await saveProgress(item, 12, 90, false);
  const recent = await listVideos(
    { kind: 'recent' },
    1,
    6,
    null,
    new AbortController().signal,
    'guest',
  );
  await saveProgress(item, 70, 90, false);
  const tree = await mount(Player, { item: recent.rows[0], s: 1, close() {}, play() {} });
  t.after(() => unmount(tree));
  const media = players.at(-1);
  await act(async () => media.dispatchEvent(new Event('loadedmetadata')));
  assert.equal(media.currentTime, 70);
});

test('a stale live buffering flag does not rotate a playing stream or hide a later freeze', async (t) => {
  const { first, requests, step } = await liveFixture(
    t,
    () => liveSource(10000),
    0,
    () => true,
  );
  first.readyState = 3;
  await step(9);
  first.readyState = 2;
  await step(1);
  first.readyState = 3;
  await step(22);
  assert.equal(requests.length, 1);
  assert.equal(first.active, true);
  // Leave readyState high but stop delivering playhead updates.
  await act(async () => {
    for (let i = 0; i < 9; i++) t.mock.timers.tick(1000);
    t.mock.timers.tick(499);
  });
  assert.equal(requests.length, 1);
  await act(async () => t.mock.timers.tick(1));
  assert.equal(first.active, false);
  assert.equal(requests.length, 2);
  assert.deepEqual(requests[1].hosts, ['primary.invalid']);
});

test('a stale live buffering flag permits a preferred quality probe after sustained progress', async (t) => {
  const { loads, requests, step } = await liveFixture(
    t,
    (n) => liveSource(n === 1 ? 250 : 10000),
    10000,
    () => true,
  );
  await step(44);
  assert.equal(requests.length, 1);
  await step(1);
  assert.deepEqual(loads, [250, 10000]);
  assert.equal(requests.length, 2);
});

test('repeated live starvation triggers recovery even if the media clock jumps ahead', () => {
  const { LiveRecovery } = require('../src/media/liveRecovery');
  function run(waiting, paused = false) {
    const recovery = new LiveRecovery();
    recovery.reset(10000);
    recovery.received(liveSource(10000).live, 0);
    for (let i = 1; i <= 30; i++) {
      const starving = waiting(i);
      const status = recovery.tick(1000 * i, i, paused, !starving, starving);
      if (status === 'stalled') return i;
    }
    return null;
  }
  assert.equal(
    run((i) => i >= 6 && i < 10),
    null,
  );
  assert.equal(
    run((i) => i % 2 === 0, true),
    null,
  );
  assert.equal(
    run((i) => i % 4 === 0),
    null,
  );
  const time = run((i) => i % 4 !== 0);
  assert.ok(time >= 12 && time <= 22, 'sustained frequent buffering should rotate a line');
});

test('live controls reuse one playhead sample and never read native media during render', async (t) => {
  const extras = require('../playbackExtras');
  const renders = t.mock.method(extras, 'useExtras');
  const { first, tree, step } = await liveFixture(t, () => liveSource(10000));
  await step(7);
  let at = 7,
    reads = 0,
    buffers = 0;
  Object.defineProperties(first, {
    currentTime: {
      get() {
        reads++;
        return at;
      },
    },
    buffered: {
      get() {
        buffers++;
        return { length: 1, start: () => 1, end: () => at + 3.2 };
      },
    },
  });
  const advance = () =>
    act(async () => {
      at++;
      first.dispatchEvent(new Event('timeupdate'));
      t.mock.timers.tick(1000);
    });
  const before = renders.mock.callCount();
  for (let i = 0; i < 6; i++) await advance();
  assert.ok(
    renders.mock.callCount() - before <= 1,
    'the hidden live clock should not rerender the player',
  );
  assert.deepEqual([reads, buffers], [6, 0]);
  await act(async () => events.emit('remote', { eventType: 'up', eventKeyAction: 0 }));
  assert.match(JSON.stringify(tree.toJSON()), /0:13/);
  assert.deepEqual([reads, buffers], [6, 0]);
  await advance();
  assert.match(JSON.stringify(tree.toJSON()), /已缓冲 3 秒/);
  assert.deepEqual([reads, buffers], [7, 1]);
  await act(async () => events.emit('hardwareBackPress'));
  await act(async () => events.emit('remote', { eventType: 'up', eventKeyAction: 0 }));
  assert.deepEqual([reads, buffers], [7, 1]);
});

test('unused subtitles and chapters stay off the startup path until the first controls', async (t) => {
  appFixture(t);
  const signed = t.mock.method(api, 'signed', async () => ({
    view_points: [{ title: 'One', from: 5, content: 'Chapter' }],
    subtitle: { subtitles: [{ lan: 'en', lan_doc: 'English' }] },
  }));
  const tree = await mount(Player, {
    item: { id: 'BV1234567890', title: 'Test', aid: 81, cid: 42 },
    close() {},
    play() {},
    s: 1,
  });
  t.after(() => unmount(tree));
  assert.equal(players.at(-1).paused, false);
  assert.equal(signed.mock.callCount(), 0);
  for (const eventType of ['down', 'up']) {
    await act(async () => events.emit('remote', { eventType, eventKeyAction: 0 }));
    assert.match(JSON.stringify(tree.toJSON()), /章节/);
    await act(async () => events.emit('hardwareBackPress'));
  }
  assert.equal(signed.mock.callCount(), 1);
  assert.equal(signed.mock.calls[0].arguments[0], '/x/player/wbi/v2');
});

test('saved subtitles and active masks still fetch their metadata at startup', async (t) => {
  t.mock.method(global, 'fetch', async () => ({
    ok: true,
    arrayBuffer: async () => new ArrayBuffer(0),
  }));
  const { useExtras } = require('../playbackExtras');
  const { defaults } = require('../presentation');
  const signed = t.mock.method(api, 'signed', async () => ({}));
  const item = { title: 'Fixture', aid: 81, cid: 42 };
  for (const mode of [{ subLang: 'en' }, { secondary: 'es' }, { mask: true, danmaku: true }]) {
    const tree = await mount(() => {
      useExtras(item, 0, 100, { ...defaults, ...mode }, null, false);
      return null;
    }, {});
    await unmount(tree);
  }
  assert.equal(signed.mock.callCount(), 3);
});

test('quick episode changes reuse one short-lived directory and never reuse user state', async (t) => {
  const signal = new AbortController().signal;
  let reads = 0;
  let logged = false;
  let now = 10_000;
  t.mock.method(Date, 'now', () => now);
  t.mock.method(global, 'fetch', async (url) => ({
    ok: true,
    json: async () => {
      if (url.includes('/nav')) return { code: 0, data: { isLogin: logged, mid: 42 } };
      reads++;
      return {
        code: 0,
        result: {
          episodes: [20, 21].map((id) => ({
            id,
            title: 'Part ' + id,
            cid: id + 100,
            aid: 1000 + id,
            play_url: 'private',
          })),
          user_status: { progress: 60 },
        },
      };
    },
  }));
  const first = await api.videoDetails({ title: 'Series', epid: 20, startAt: 8 }, signal);
  assert.equal(first.cid, 120);
  const second = await api.videoDetails({ title: 'Series', epid: 21, startAt: 17 }, signal);
  assert.equal(reads, 1);
  assert.equal(second.cid, 121);
  assert.equal(second.startAt, 17);
  assert.doesNotMatch(JSON.stringify(second), /private|user_status|progress/);
  now += 121_000;
  await api.videoDetails(first, signal);
  assert.equal(reads, 2);
  logged = true;
  await api.confirmSession();
  await api.videoDetails(first, signal);
  assert.equal(reads, 3);
  logged = false;
  await api.logout();
  await api.videoDetails(first, signal);
  assert.equal(reads, 4);
  api.dropEpisodeDirectory();
  await api.videoDetails(first, signal);
  assert.equal(reads, 5);
  api.dropEpisodeDirectory();
});

test('large or canceled season responses cannot fill the episode directory', async (t) => {
  let reads = 0;
  let large = false;
  const c = new AbortController();
  t.mock.method(global, 'fetch', async () => ({
    ok: true,
    json: async () => {
      reads++;
      if (reads === 1) c.abort();
      return {
        code: 0,
        result: {
          episodes: Array.from({ length: large ? 256 : 1 }, (_, i) => ({
            id: i + 55,
            cid: i + 60,
            title: 'Part',
          })),
        },
      };
    },
  }));
  const item = { title: 'Clip', epid: 55 };
  await assert.rejects(api.videoDetails(item, c.signal), /已取消/);
  large = true;
  for (let i = 0; i < 2; i++) await api.videoDetails(item, new AbortController().signal);
  assert.equal(reads, 3);
  api.dropEpisodeDirectory();
});

test('Vega memory warnings and Home drop the directory and detach listeners on exit', async (t) => {
  appFixture(t);
  const drop = t.mock.method(api, 'dropEpisodeDirectory');
  const memory = require('./tv.cjs').mocks['./src/NativeBiliMemory'];
  const trim = t.mock.method(memory, 'releaseFreePages', () => false);
  const tree = await mount(rn.App, {});
  const calls = drop.mock.callCount();
  await act(async () => events.emit('memoryWarning'));
  assert.equal(drop.mock.callCount(), calls + 1);
  await act(async () => events.emit('change', 'background'));
  assert.equal(drop.mock.callCount(), calls + 2);
  await unmount(tree);
  assert.equal(events.listenerCount('memoryWarning'), 0);
  assert.equal(trim.mock.callCount(), 2);
});

test('release cover memory after leaving the grid without clearing a quick return', async (t) => {
  appFixture(t);
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const images = require('@amazon-devices/react-native-fast-image');
  const clear = t.mock.method(images, 'clearMemoryCache');
  const tree = await mount(rn.App, {});
  const tick = (ms) => act(async () => t.mock.timers.tick(ms));
  const play = () => act(async () => events.emit('url', { url: link }));
  await tick(1000);
  await play();
  await tick(699);
  await act(async () => events.emit('hardwareBackPress'));
  await tick(1000);
  assert.equal(clear.mock.callCount(), 0);
  await play();
  await tick(700);
  await tick(5000);
  assert.equal(clear.mock.callCount(), 1);
  await act(async () => events.emit('change', 'background'));
  assert.equal(clear.mock.callCount(), 2);
  await unmount(tree);
});

test('cover cleanup failures cannot interrupt playback or Home', async (t) => {
  appFixture(t);
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const images = require('@amazon-devices/react-native-fast-image');
  const clear = t.mock.method(images, 'clearMemoryCache', async () => {
    throw Error('private fixture');
  });
  clear.mock.mockImplementationOnce(() => {
    throw Error('private fixture');
  });
  const log = t.mock.method(console, 'warn', () => {});
  const tree = await mount(rn.App, {});
  t.after(() => unmount(tree));
  await act(async () => events.emit('memoryWarning'));
  await act(async () => events.emit('url', { url: link }));
  await act(async () => t.mock.timers.tick(350));
  assert.ok(tree.root.findByType('Surface'));
  await act(async () => events.emit('change', 'background'));
  await act(async () => t.mock.timers.tick(2000));
  assert.equal(clear.mock.callCount(), 2);
  assert.equal(tree.root.findAllByType('Surface').length, 0);
  assert.equal(
    log.mock.calls.filter((c) => c.arguments[0] === 'Image cleanup unavailable').length,
    2,
  );
  assert.ok(!log.mock.calls.some((c) => c.arguments.join(' ').includes('private fixture')));
});

test('an idle page trim runs once after exit and stays out of quick replays and Home', async (t) => {
  appFixture(t);
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const memory = require('./tv.cjs').mocks['./src/NativeBiliMemory'];
  const trim = t.mock.method(memory, 'releaseFreePages');
  const tree = await mount(rn.App, {});
  const tick = (ms) => act(async () => t.mock.timers.tick(ms));
  const play = () => act(async () => events.emit('url', { url: link }));
  const back = () => act(async () => events.emit('hardwareBackPress'));
  await tick(6000);
  await play();
  await back();
  await tick(4999);
  await play();
  await tick(6000);
  assert.equal(trim.mock.callCount(), 0);
  await back();
  await tick(5000);
  await tick(6000);
  assert.equal(trim.mock.callCount(), 1);
  await play();
  await back();
  await act(async () => events.emit('change', 'background'));
  await act(async () => events.emit('change', 'active'));
  await tick(6000);
  assert.equal(trim.mock.callCount(), 2);
  await play();
  await back();
  await unmount(tree);
  await tick(6000);
  assert.equal(trim.mock.callCount(), 2);
});

test('Home collects only after the player unmounts, once per playback', async (t) => {
  const calls = [];
  appFixture(t, () => calls.push(tree.toJSON() === null ? 'hidden' : 'visible'));
  const memory = require('./tv.cjs').mocks['./src/NativeBiliMemory'];
  t.mock.method(memory, 'releaseFreePages', () => calls.push('trim'));
  const tree = await mount(rn.App, {});
  t.after(() => unmount(tree));
  const change = (state) => act(async () => events.emit('change', state));
  await change('background');
  await change('active');
  await act(async () => events.emit('url', { url: link }));
  await act(async () => events.emit('memoryWarning'));
  assert.deepEqual(calls, ['trim', 'trim']);
  await act(async () => {
    events.emit('change', 'background');
    assert.equal(players.at(-1).active, false);
    assert.deepEqual(calls, ['trim', 'trim', 'trim']);
  });
  await change('background');
  assert.deepEqual(calls.slice(3), ['hidden', 'trim']);
  await change('active');
  assert.match(JSON.stringify(tree.toJSON()), /继续观看/);
  await change('background');
  assert.deepEqual(calls.slice(3), ['hidden', 'trim', 'trim']);
});

test('a quiet library collects once after Back and defers while the remote is in use', async (t) => {
  const calls = [];
  appFixture(t, () => calls.push('collect'));
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const memory = require('./tv.cjs').mocks['./src/NativeBiliMemory'];
  t.mock.method(memory, 'releaseFreePages', () => calls.push('trim'));
  const tree = await mount(rn.App, {});
  t.after(() => unmount(tree));
  await act(async () => events.emit('url', { url: link }));
  await act(async () => events.emit('hardwareBackPress'));
  await act(async () => t.mock.timers.tick(4500));
  await act(async () => events.emit('remote', { eventType: 'right', eventKeyAction: 0 }));
  await act(async () => t.mock.timers.tick(4999));
  assert.deepEqual(calls, []);
  await act(async () => t.mock.timers.tick(1));
  await act(async () => t.mock.timers.tick(11000));
  assert.deepEqual(calls, ['trim', 'collect', 'trim']);
  await act(async () => events.emit('change', 'background'));
  assert.deepEqual(calls.slice(3), ['trim']);
  await act(async () => events.emit('change', 'active'));
  await act(async () => t.mock.timers.tick(11000));
  await act(async () => events.emit('change', 'background'));
  assert.deepEqual(calls.slice(3), ['trim', 'trim']);
});

test('a failed initial trim cannot skip a quiet collection or its final trim', async (t) => {
  const calls = [];
  appFixture(t, () => calls.push('collect'));
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const memory = require('./tv.cjs').mocks['./src/NativeBiliMemory'];
  t.mock.method(memory, 'releaseFreePages', () => {
    calls.push('trim');
    if (calls.length === 1) throw Error('private allocator details');
  });
  const warnings = t.mock.method(console, 'warn', () => {});
  const tree = await mount(rn.App, {});
  t.after(() => unmount(tree));
  await act(async () => events.emit('url', { url: link }));
  await act(async () => events.emit('hardwareBackPress'));
  await act(async () => t.mock.timers.tick(5000));
  assert.deepEqual(calls, ['trim', 'collect', 'trim']);
  assert.deepEqual(
    warnings.mock.calls.map((c) => c.arguments.join(' ')),
    ['Memory trim unavailable'],
  );
});

function delayMediaRelease(t) {
  const visits = [];
  t.mock.method(
    require('../src/media/lifetime'),
    'pendingMediaRelease',
    () => new Promise((resolve) => visits.push(resolve)),
  );
  return visits;
}

test('late adapter release cannot collect during input, another route or a replay', async (t) => {
  const collect = t.mock.fn();
  appFixture(t, collect);
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { default: Library } = require('../Library');
  const visits = delayMediaRelease(t);
  const tree = await mount(rn.App, {});
  t.after(() => unmount(tree));
  const play = () => act(async () => events.emit('url', { url: link }));
  const back = () => act(async () => events.emit('hardwareBackPress'));
  const wait = () => act(async () => t.mock.timers.tick(5000));
  await play();
  await back();
  await wait();
  assert.equal(visits.length, 1);
  await act(async () => events.emit('remote', { eventType: 'select' }));
  await act(async () => visits[0]());
  await wait();
  await act(async () => tree.root.findByType(Library).props.open('settings'));
  await act(async () => visits[1]());
  await wait();
  assert.equal(visits.length, 2);
  await back();
  await wait();
  await play();
  await act(async () => visits[2]());
  assert.equal(collect.mock.callCount(), 0);
  await back();
  await wait();
  await act(async () => visits[3]());
  assert.equal(collect.mock.callCount(), 1);
});

test('Home takes over cleanup if the library is still waiting on the adapter', async (t) => {
  const collect = t.mock.fn();
  appFixture(t, collect);
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const visits = delayMediaRelease(t);
  const tree = await mount(rn.App, {});
  t.after(() => unmount(tree));
  await act(async () => events.emit('url', { url: link }));
  await act(async () => events.emit('hardwareBackPress'));
  await act(async () => t.mock.timers.tick(5000));
  await act(async () => events.emit('change', 'background'));
  assert.equal(visits.length, 2);
  await act(async () => visits[0]());
  assert.equal(collect.mock.callCount(), 0);
  await act(async () => visits[1]());
  await act(async () => events.emit('change', 'active'));
  await act(async () => t.mock.timers.tick(9000));
  assert.equal(collect.mock.callCount(), 1);
});

test('the library still trims when optional collection fails', async (t) => {
  appFixture(t, () => {
    throw Error('private runtime details');
  });
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const trim = t.mock.method(
    require('./tv.cjs').mocks['./src/NativeBiliMemory'],
    'releaseFreePages',
  );
  const warnings = t.mock.method(console, 'warn', () => {});
  const tree = await mount(rn.App, {});
  t.after(() => unmount(tree));
  await act(async () => events.emit('url', { url: link }));
  await act(async () => events.emit('hardwareBackPress'));
  await act(async () => t.mock.timers.tick(5000));
  assert.equal(trim.mock.callCount(), 1);
  assert.deepEqual(
    warnings.mock.calls.map((c) => c.arguments.join(' ')),
    ['Media collection unavailable'],
  );
});

test('a late adapter can only trigger collection during its own background visit', async (t) => {
  const collect = t.mock.fn();
  appFixture(t, collect);
  const visits = delayMediaRelease(t);
  const tree = await mount(rn.App, {});
  t.after(() => unmount(tree));
  const play = () => act(async () => events.emit('url', { url: link }));
  const change = (state) => act(async () => events.emit('change', state));
  await play();
  await change('background');
  assert.equal(collect.mock.callCount(), 0);
  await change('active');
  await act(async () => events.emit('hardwareBackPress'));
  await play();
  await change('background');
  assert.equal(visits.length, 2);
  await act(async () => visits[0]());
  assert.equal(collect.mock.callCount(), 0);
  await act(async () => visits[1]());
  assert.equal(collect.mock.callCount(), 1);
});

test('a quick return skips collection while the app is visible', async (t) => {
  const collect = t.mock.fn();
  appFixture(t, collect);
  const tree = await mount(rn.App, {});
  t.after(() => unmount(tree));
  await act(async () => events.emit('url', { url: link }));
  await act(async () => {
    events.emit('change', 'background');
    events.emit('change', 'active');
  });
  assert.match(JSON.stringify(tree.toJSON()), /继续观看/);
  assert.equal(collect.mock.callCount(), 0);
});

test('a memory hint failure cannot prevent a VOD resume prompt or expose native details', async (t) => {
  appFixture(t, () => {
    throw Error('private runtime details');
  });
  const memory = require('./tv.cjs').mocks['./src/NativeBiliMemory'];
  t.mock.method(memory, 'releaseFreePages', () => {
    throw Error('private details');
  });
  const warnings = t.mock.method(console, 'warn', () => {});
  const tree = await mount(rn.App, {});
  t.after(() => unmount(tree));
  await act(async () => events.emit('url', { url: link }));
  await act(async () => events.emit('change', 'background'));
  await act(async () => events.emit('change', 'active'));
  assert.match(JSON.stringify(tree.toJSON()), /继续观看/);
  assert.deepEqual(
    warnings.mock.calls.map((c) => c.arguments.join(' ')),
    ['Memory trim unavailable', 'Media collection unavailable'],
  );
});

test('a timed-out adapter never prevents native release or leaks error contents', async (t) => {
  const { MediaLifetime } = require('../src/media/lifetime');
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const warnings = t.mock.method(console, 'warn', () => {});
  const calls = [];
  const session = () =>
    new MediaLifetime(
      {
        initialize: async () => calls.push('open'),
        pause() {},
        deinitialize: async () => calls.push('close'),
      },
      () => {},
    );
  const first = session();
  await first.initialize();
  first.adapter = { destroy: () => new Promise(() => {}) };
  first.release();
  const second = session();
  const ready = second.initialize();
  t.mock.timers.tick(4000);
  assert.equal(await ready, true);
  second.adapter = {
    destroy: async () => {
      throw Error('private URL');
    },
  };
  second.release();
  const third = session();
  await third.initialize();
  third.release();
  assert.deepEqual(calls, ['open', 'close', 'open', 'close', 'open', 'close']);
  assert.deepEqual(
    warnings.mock.calls.map((c) => c.arguments.join(' ')),
    ['Media cleanup incomplete adapter timeout', 'Media cleanup incomplete adapter error'],
  );
});

test('a finished cast releases native media while the TV waits for a replay', async (t) => {
  appFixture(t);
  const { cast, controls } = require('../cast/receiver');
  cast.reset();
  cast.activeKey = 19;
  const tree = await mount(Player, {
    item: { id: 'BV1234567890', title: 'Synthetic cast', castKey: 19 },
    s: 1,
    play() {},
    close() {},
  });
  t.after(async () => {
    await unmount(tree);
    cast.reset();
  });
  const media = players.at(-1);
  const release = t.mock.method(media, 'deinitialize');
  const finish = (player) => {
    player.currentTime = 90;
    player.dispatchEvent(new Event('timeupdate'));
    player.dispatchEvent(new Event('ended'));
    // Vega can deliver a final clock sample on the same turn as ended.
    player.dispatchEvent(new Event('timeupdate'));
    player.dispatchEvent(new Event('pause'));
  };
  await act(async () => finish(media));
  assert.equal(cast.status.playState, 'end');
  assert.equal(release.mock.callCount(), 1);
  assert.equal(media.active, false);
  media.dispatchEvent(new Event('pause'));
  assert.equal(cast.status.playState, 'end');
  await act(async () => controls.emit('command', { type: 'resume' }));
  const replay = players.at(-1);
  assert.notEqual(replay, media);
  assert.equal(replay.currentTime, 0);
  assert.equal(replay.active, true);
  await act(async () => finish(replay));
  assert.equal(replay.active, false);
  await act(async () => tree.root.findByType('Pressable').props.onPress());
  assert.equal(players.at(-1).active, true);
  assert.equal(players.at(-1).currentTime, 0);
  assert.equal(release.mock.callCount(), 1);
  assert.equal(storage.has('bilitv.recent.guest'), false);
});

test('completed VOD keeps its completion record but never reopens a decoder on Home', async (t) => {
  appFixture(t);
  const tree = await mount(rn.App, {});
  t.after(() => unmount(tree));
  await act(async () => events.emit('url', { url: link }));
  const media = players.at(-1);
  await act(async () => {
    media.currentTime = 90;
    media.dispatchEvent(new Event('timeupdate'));
    media.dispatchEvent(new Event('ended'));
  });
  assert.equal(media.active, false);
  assert.equal(JSON.parse(storage.get('bilitv.recent.guest'))[0].finished, true);
  const count = players.length;
  await act(async () => events.emit('change', 'background'));
  await act(async () => events.emit('change', 'active'));
  assert.equal(players.length, count);
  assert.equal(storage.has('bilitv.suspended.guest'), false);
  assert.equal(tree.root.findAllByType(Player).length, 0);
});

test('natural end still follows repeat and next with one new player', async (t) => {
  appFixture(t);
  t.mock.method(api, 'videoDetails', async (item) => ({
    ...item,
    cid: item.cid || 42,
    episodes: [
      { id: 'BV1234567890', title: 'First', cid: 42 },
      { id: 'BV1234567891', title: 'Second', cid: 43 },
    ],
  }));
  for (const ending of ['repeat', 'next']) {
    storage.set('bilitv.display', JSON.stringify({ ending }));
    const tree = await mount(rn.App, {});
    try {
      await act(async () => events.emit('url', { url: link }));
      const original = players.at(-1);
      const before = players.length;
      await act(async () => {
        original.currentTime = 90;
        original.dispatchEvent(new Event('timeupdate'));
        original.dispatchEvent(new Event('ended'));
      });
      assert.equal(players.length, before + 1, ending);
      assert.equal(original.active, false);
      assert.equal(players.at(-1).active, true);
      assert.equal(
        tree.root.findByType(Player).props.item.id,
        ending === 'next' ? 'BV1234567891' : 'BV1234567890',
      );
    } finally {
      await unmount(tree);
    }
  }
});

test('the local MP4 remote stays immediate and a busy native seek has a finite deadline', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { ProgressiveSeek } = require('../src/media/progressiveSeek');
  const media = { currentTime: 4, seeking: false };
  const failed = t.mock.fn();
  const seek = new ProgressiveSeek(media, failed);
  seek.request(14, false);
  assert.equal(media.currentTime, 14);
  media.seeking = true;
  seek.request(24, false);
  seek.request(seek.target + 10, false);
  assert.equal(seek.target, 34);
  assert.equal(media.currentTime, 14);
  media.seeking = false;
  t.mock.timers.tick(100);
  assert.equal(media.currentTime, 34);
  assert.equal(seek.target, undefined);
  media.seeking = true;
  seek.request(6, true);
  for (let i = 0; i < 95; i++) t.mock.timers.tick(100);
  assert.equal(failed.mock.callCount(), 1);
  assert.equal(seek.target, undefined);
  media.seeking = false;
  seek.request(12, false);
  assert.equal(media.currentTime, 34, 'an expired player cannot start a later seek');
  seek.close();
});

test('a burst of MP4 sender positions becomes one native seek and cannot outlive the cast', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  appFixture(t);
  const { cast, controls } = require('../cast/receiver');
  const progressive = require('../src/media/progressive');
  t.mock.method(progressive, 'attachProgressive', async () => ({
    duration: 56,
    video: { width: 3840, height: 2160 },
    needsReload: () => false,
  }));
  cast.reset();
  cast.activeKey = 35;
  const tree = await mount(Player, {
    item: { title: 'MP4', castKey: 35, directUrl: 'http://example.invalid/large.mp4' },
    s: 1,
    play() {},
    close() {},
  });
  let mounted = true;
  t.after(async () => {
    if (mounted) await unmount(tree);
    cast.reset();
  });
  const player = players.at(-1);
  const writes = [];
  Object.defineProperty(player, 'currentTime', {
    get: () => writes.at(-1) ?? 9,
    set: (position) => writes.push(position),
  });
  const send = (positionSec) => controls.emit('command', { type: 'seek', positionSec });
  await act(async () => {
    send(45);
    t.mock.timers.tick(250);
    send(22);
    t.mock.timers.tick(250);
    send(6);
  });
  assert.deepEqual(writes, [], 'avoid starting a decoder seek for a transient target');
  t.mock.timers.tick(400);
  assert.deepEqual(writes, [6]);
  player.seeking = true;
  await act(async () => send(39));
  t.mock.timers.tick(600);
  assert.deepEqual(writes, [6], 'one native seek at a time');
  await act(async () => send(12));
  player.seeking = false;
  t.mock.timers.tick(500);
  assert.deepEqual(writes, [6, 12], 'resume at the last pending target');
  await act(async () => send(46));
  await unmount(tree);
  mounted = false;
  t.mock.timers.tick(12000);
  assert.deepEqual(writes, [6, 12]);
});

test('a heavy MP4 seek replaces one decoder and keeps the latest sender position and pause', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  appFixture(t);
  const { cast, controls } = require('../cast/receiver');
  const progressive = require('../src/media/progressive');
  const attached = [];
  const destroyed = [];
  let release;
  const closing = new Promise((resolve) => (release = resolve));
  t.mock.method(progressive, 'attachProgressive', async (v, url, register) => {
    assert.equal(players.filter((player) => player.active).length, 1);
    const id = attached.push(v);
    register({
      destroy() {
        destroyed.push(id);
        if (id === 1) return closing;
      },
    });
    return {
      duration: 56,
      video: { width: 3840, height: 2160 },
      needsReload: (pos) => id === 1 && pos >= 30,
    };
  });
  cast.reset();
  cast.activeKey = 36;
  const tree = await mount(Player, {
    item: { title: 'MP4', castKey: 36, directUrl: 'http://example.invalid/large.mp4' },
    s: 1,
    play() {},
    close() {},
  });
  t.after(async () => {
    release();
    await unmount(tree);
    cast.reset();
  });
  const send = (type, positionSec) => controls.emit('command', { type, positionSec });
  const first = attached[0];
  const original = tree.root.findByType('Surface');
  const detachOriginal = original.props.onSurfaceViewDestroyed;
  await act(async () => original.props.onSurfaceViewCreated('first'));
  await act(async () => {
    send('seek', 45);
    send('seek', 6);
    t.mock.timers.tick(400);
  });
  assert.equal(
    first.currentTime,
    6,
    'discard transient sender positions before deciding to replace',
  );
  assert(tree.root.findByType('Surface') === original);
  await act(async () => {
    send('seek', 39);
    t.mock.timers.tick(400);
  });
  assert.equal(first.currentTime, 6, 'do not start a native seek on the old decoder');
  assert.deepEqual(destroyed, [1]);
  assert.equal(attached.length, 1);
  assert.equal(cast.status.duration, 56);
  const replacement = tree.root.findByType('Surface');
  assert(replacement !== original, 'release the old surface queue during decoder renewal');
  const initializing = players.at(-1);
  assert(!initializing.active);
  const bind = t.mock.method(initializing, 'setSurfaceHandle');
  const clear = t.mock.method(initializing, 'clearSurfaceHandle');
  await act(async () => replacement.props.onSurfaceViewCreated('next'));
  assert.equal(bind.mock.callCount(), 0);
  await act(async () => {
    send('seek', 14);
    send('pause');
    send('seek', 12.5);
  });
  assert.equal(cast.status.progress, 12.5);
  await act(async () => release());
  const next = attached[1];
  assert.equal(first.active, false);
  assert.equal(next.active, true);
  assert.equal(next, initializing);
  assert.deepEqual(
    bind.mock.calls.map((call) => call.arguments),
    [['next']],
  );
  await act(async () => detachOriginal('first'));
  assert.equal(clear.mock.callCount(), 0, 'a late destroy must not detach the new surface');
  assert.equal(next.paused, true);
  await act(async () => next.dispatchEvent(new Event('loadedmetadata')));
  assert.equal(next.currentTime, 12.5);
  assert.equal(cast.status.playState, 'paused');
  await act(async () => send('resume'));
  assert.equal(next.paused, false);
  await act(async () => {
    send('seek', 32);
    t.mock.timers.tick(400);
  });
  assert.equal(next.currentTime, 32);
  assert.equal(attached.length, 2);
});

test('an MP4 decoder that initializes first waits for its own surface', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  appFixture(t);
  const { cast, controls } = require('../cast/receiver');
  const progressive = require('../src/media/progressive');
  const { VideoPlayer } = require('./tv.cjs').mocks['@amazon-devices/react-native-w3cmedia'];
  const calls = [];
  t.mock.method(VideoPlayer.prototype, 'setSurfaceHandle', (handle) => calls.push(handle));
  t.mock.method(progressive, 'attachProgressive', async () => ({
    duration: 56,
    video: { width: 1920, height: 1080 },
    needsReload: () => true,
  }));
  cast.reset();
  cast.activeKey = 37;
  const tree = await mount(Player, {
    item: { title: 'MP4', castKey: 37, directUrl: 'http://example.invalid/flash.mp4' },
    s: 1,
    play() {},
    close() {},
  });
  t.after(async () => {
    await unmount(tree);
    cast.reset();
  });
  const old = tree.root.findByType('Surface').props;
  await act(async () => old.onSurfaceViewCreated('initial'));
  await act(async () => controls.emit('command', { type: 'pause' }));
  await act(async () => {
    controls.emit('command', { type: 'seek', positionSec: 37 });
    t.mock.timers.tick(400);
  });
  const next = players.at(-1);
  assert.equal(next.paused, true);
  assert.deepEqual(calls, ['initial'], 'never rebind the previous surface to a new decoder');
  await act(async () => {
    old.onSurfaceViewDestroyed('initial');
    tree.root.findByType('Surface').props.onSurfaceViewCreated('replacement');
    next.dispatchEvent(new Event('loadedmetadata'));
  });
  assert.equal(next.currentTime, 37);
  assert.deepEqual(calls, ['initial', 'replacement']);
  assert.equal(next.paused, true);
});

test('a cast seek after completion rebuilds at the target and waits for Play', async (t) => {
  appFixture(t);
  const { cast, controls } = require('../cast/receiver');
  cast.reset();
  cast.activeKey = 12;
  const tree = await mount(Player, {
    item: { id: 'BV1234567890', title: 'Test', castKey: 12 },
    s: 1,
    play() {},
    close() {},
  });
  t.after(async () => {
    await unmount(tree);
    cast.reset();
  });
  const first = players.at(-1);
  await act(async () => {
    first.dispatchEvent(new Event('loadedmetadata'));
    first.currentTime = 90;
    first.dispatchEvent(new Event('timeupdate'));
    first.dispatchEvent(new Event('ended'));
  });
  await act(async () => controls.emit('command', { type: 'seek', positionSec: 12 }));
  const next = players.at(-1);
  assert.notEqual(first, next);
  await act(async () => next.dispatchEvent(new Event('loadedmetadata')));
  assert.equal(next.currentTime, 12);
  assert.equal(next.paused, true);
  assert.equal(cast.status.playState, 'paused');
  await act(async () => controls.emit('command', { type: 'resume' }));
  assert.equal(next.paused, false);
});

test('an immediate DLNA Play after ending and seeking retains the requested position', async (t) => {
  appFixture(t);
  const { cast, controls } = require('../cast/receiver');
  cast.reset();
  const peer = '192.168.1.5';
  cast.handleDlnaAction('SetAVTransportURI', { peer, uri: 'http://192.168.1.5/clip.mp4' });
  const dispatch = (c) => controls.emit('command', c);
  cast.onIntent(dispatch);
  cast.activeKey = 4;
  const tree = await mount(Player, {
    item: { id: 'BV1234567890', title: 'Test', castKey: 4 },
    s: 1,
    play() {},
    close() {},
  });
  t.after(async () => {
    cast.emitter.removeListener('intent', dispatch);
    await unmount(tree);
    cast.reset();
  });
  const first = players.at(-1);
  await act(async () => {
    first.dispatchEvent(new Event('loadedmetadata'));
    first.currentTime = 90;
    first.dispatchEvent(new Event('ended'));
  });
  await act(async () => {
    cast.handleDlnaAction('Seek', { peer, positionSec: 12 });
    cast.handleDlnaAction('Play', { peer });
  });
  const next = players.at(-1);
  await act(async () => next.dispatchEvent(new Event('loadedmetadata')));
  assert.equal(next.currentTime, 12);
  assert.equal(next.paused, false);
});

test('the selected rate returns on a fresh decoder after ending, without interrupting held speed', async (t) => {
  appFixture(t);
  const tree = await mount(Player, {
    item: { id: 'BV1234567890', title: 'Track' },
    s: 1,
    play() {},
    close() {},
  });
  t.after(() => unmount(tree));
  const press = async (label) => {
    const button = tree.root
      .findAllByType('Pressable')
      .find((node) => node.findAllByType('Text').some((text) => text.children.join('') === label));
    assert.ok(button, label);
    await act(async () => button.props.onPress());
  };
  const first = players.at(-1);
  await act(async () => events.emit('remote', { eventType: 'up', eventKeyAction: 0 }));
  await press('倍速');
  await press('1.5×');
  assert.equal(first.playbackRate, 1.5);
  await act(async () => first.dispatchEvent(new Event('ended')));
  await act(async () => tree.root.findByType('Pressable').props.onPress());
  const second = players.at(-1);
  assert.notEqual(first, second);
  await act(async () => second.dispatchEvent(new Event('loadedmetadata')));
  assert.equal(second.playbackRate, 1.5);
  const surface = tree.root.findByType('Pressable');
  await act(async () => surface.props.onLongPress());
  await act(async () => second.dispatchEvent(new Event('playing')));
  assert.equal(second.playbackRate, 2);
  await act(async () => surface.props.onPressOut());
  assert.equal(second.playbackRate, 1.5);
});

async function openQualityMenu(tree) {
  await act(async () => events.emit('remote', { eventType: 'up', eventKeyAction: 0 }));
  const buttons = () => tree.root.findAllByType('Pressable');
  const label = (button) =>
    button
      .findAllByType('Text')
      .map((node) => node.children.join(''))
      .join('');
  const press = async (name) => {
    const button = buttons().find((node) => label(node) === name);
    assert.ok(button, name);
    await act(async () => button.props.onPress());
  };
  await press('画质');
  const text = tree.root
    .findAllByType('Text')
    .map((node) => node.children.filter((value) => typeof value === 'string').join(''))
    .join('\n');
  return { labels: buttons().map(label), text, press };
}

test('live quality labels come from this room and a stale preference does not cause repeated probes', async (t) => {
  const { tree, requests, step } = await liveFixture(t, () => {
    const { live } = liveSource(250);
    live.accept = [
      { qn: 250, label: 'Room HD' },
      { qn: 80, label: 'Room SD' },
    ];
    return { live };
  });
  await step(95);
  const { labels, text, press } = await openQualityMenu(tree);
  assert.match(text, /首选画质 当前不可用 · 当前画质 Room HD/);
  assert.doesNotMatch(text, /10000|已临时降低画质/);
  assert.ok(labels.includes('Room HD') && labels.includes('Room SD'));
  assert.equal(requests.length, 1);
  assert.equal(storage.get('bilitv.quality.live'), '10000');
  await press('Room SD');
  assert.equal(requests.at(-1).q, 80);
  assert.equal(storage.get('bilitv.quality.live'), '80');
});

test('DASH, PGC and single-stream playback preserve web labels but only offer delivered, usable representations', async (t) => {
  storage.clear();
  const wbi = require('../upstream/wbi');
  t.mock.method(wbi, 'getWbiKeys', async () => ({}));
  t.mock.method(wbi, 'signWbi', ({ qn }) => 'qn=' + qn);
  const web = {
    accept_quality: [116, 80, 64, 32, 16],
    accept_description: ['Web 60', 'Web HD', 'Web 720', 'Web SD', 'Web Low'],
    support_formats: [{ quality: 32, new_description: 'Web 480' }],
    quality: 64,
  };
  const rep = {
    base_url: 'https://example.invalid/vid',
    codecs: 'avc1',
    width: 854,
    height: 480,
    mime_type: 'video/mp4',
    segment_base: { initialization: '0-9', index_range: '10-80' },
  };
  const media = {
    ...web,
    dash: {
      duration: 90,
      video: [
        { ...rep, id: 137 },
        { ...rep, id: 116, codecs: 'dvh1' },
        { ...rep, id: 80, segment_base: {} },
        { ...rep, id: 64, segment_base: { initialization: '30-10', index_range: '31-70' } },
        { ...rep, id: 32 },
        { ...rep, id: 32 },
        { ...rep, id: '16' },
      ],
    },
  };
  t.mock.method(global, 'fetch', async (url) => ({
    ok: true,
    json: async () => ({
      code: 0,
      data: url.includes('pgc/')
        ? { video_info: media }
        : url.includes('/wbi/')
          ? media
          : { ...web, quality: 16, durl: [{ url: rep.base_url, length: 90000 }] },
    }),
  }));
  const adapt = require('../src/media/adaptive');
  const signal = new AbortController().signal;
  const item = { id: 'BV1234567890', cid: 42, title: 'Example' };
  const source = await api.playback(item, signal);
  const pgc = await api.playback({ ...item, epid: 13 }, signal);
  assert.deepEqual(source, pgc);
  const videos = adapt.representations(source.dash).video;
  assert.deepEqual(
    videos.map((v) => v.id),
    [32, 32, 16],
  );
  const single = await api.playback(item, signal, 80, true);
  assert.equal(single.quality, 16);
  assert.deepEqual(single.support, source.support);
  storage.set('bilitv.quality', '80');
  t.mock.method(api, 'videoDetails', async (value) => value);
  const requests = [];
  t.mock.method(api, 'playback', async (value, abort, qn) => {
    requests.push(qn);
    return requests.length === 1 ? source : single;
  });
  t.mock.method(adapt, 'attachAdaptive', async (v) => {
    v.readyState = 4;
    return { video: videos[0], options: videos.map((track) => track.id) };
  });
  const tree = await mount(Player, { item, s: 1, close() {}, play() {} });
  t.after(() => unmount(tree));
  const menu = await openQualityMenu(tree);
  assert.match(menu.text, /首选画质 当前不可用 · 当前画质 Web 480/);
  assert.match(menu.text, /Web 60 · Web HD · Web 720/);
  assert.deepEqual(
    menu.labels.filter((text) => text.includes('Web')),
    ['Web 480', 'Web Low'],
  );
  await menu.press('Web Low');
  assert.deepEqual(requests, [80, 16]);
  const mp4 = await openQualityMenu(tree);
  assert.deepEqual(
    mp4.labels.filter((text) => text.includes('Web')),
    ['✓ Web Low'],
  );
  assert.match(mp4.text, /当前画质 Web Low/);
});

test('a manual quality request returning the active live tier keeps the decoder and still probes later', async (t) => {
  const { tree, first, requests, loads, step } = await liveFixture(
    t,
    (n) => liveSource(n < 3 ? 250 : 10000),
    0,
  );
  await step(5);
  const before = first.currentTime;
  const { press } = await openQualityMenu(tree);
  await press('10000');
  assert.deepEqual(
    requests.map((r) => r.q),
    [0, 10000],
  );
  assert.deepEqual(loads, [250]);
  assert.equal(first.active, true);
  assert.equal(first.currentTime, before);
  assert.equal(storage.get('bilitv.quality.live'), '10000');
  const menu = await openQualityMenu(tree);
  assert.match(menu.text, /首选画质 10000 · 当前画质 250/);
  assert.ok(menu.labels.includes('✓ 10000'));
  await step(44);
  assert.deepEqual(loads, [250]);
  await step(1);
  assert.deepEqual(
    requests.map((r) => r.q),
    [0, 10000, 10000],
  );
  assert.deepEqual(loads, [250, 10000]);
  assert.equal(players.filter((p) => p.active).length, 1);
});

test('switching back to Auto at the same delivered tier leaves a paused room paused and cancels upgrades', async (t) => {
  const { tree, first, requests, loads, step } = await liveFixture(t, () => liveSource(250));
  await step(4);
  await act(async () => first.pause());
  const { press } = await openQualityMenu(tree);
  await press('自动最高可用');
  assert.equal(storage.get('bilitv.quality.live'), '0');
  assert.equal(first.paused, true);
  assert.equal(first.active, true);
  await act(async () => first.play());
  await step(100);
  assert.deepEqual(
    requests.map((r) => r.q),
    [10000, 0],
  );
  assert.deepEqual(loads, [250]);
});

test('a real manual live switch uses the new response once and honors pause during the lookup', async (t) => {
  let complete;
  const { tree, first, requests, loads, step } = await liveFixture(
    t,
    (n) =>
      n === 1
        ? liveSource(250)
        : new Promise((resolve) => {
            complete = resolve;
          }),
    0,
  );
  await step(4);
  const { press } = await openQualityMenu(tree);
  await press('150');
  assert.equal(first.active, true);
  await act(async () => first.pause());
  await act(async () => complete(liveSource(150)));
  assert.deepEqual(
    requests.map((r) => r.q),
    [0, 150],
  );
  assert.deepEqual(loads, [250, 150]);
  assert.equal(first.active, false);
  assert.equal(players.at(-1).paused, true);
  assert.equal(storage.get('bilitv.quality.live'), '150');
});

for (const action of ['back', 'another choice', 'timeout']) {
  test('a late manual live response cannot override ' + action, async (t) => {
    let complete;
    const { tree, first, requests, loads, step } = await liveFixture(
      t,
      (n) =>
        n === 2
          ? new Promise((resolve) => {
              complete = resolve;
            })
          : liveSource(250),
      0,
    );
    await step(2);
    const { press } = await openQualityMenu(tree);
    await press('10000');
    if (action === 'back') await act(async () => events.emit('hardwareBackPress'));
    if (action === 'another choice') await press('250');
    if (action === 'timeout') await step(8);
    assert.equal(requests[1].signal.aborted, true);
    await act(async () => complete(liveSource(10000)));
    assert.deepEqual(loads, [250]);
    assert.equal(first.active, true);
    assert.equal(storage.get('bilitv.quality.live'), action === 'another choice' ? '250' : '0');
  });
}

test('a failed manual tier check leaves the stream playing with the previous preference', async (t) => {
  const { tree, first, loads, step } = await liveFixture(
    t,
    (n) => {
      if (n === 2) throw Error('temporary');
      return liveSource(250);
    },
    0,
  );
  await step(2);
  const { press } = await openQualityMenu(tree);
  await press('10000');
  assert.deepEqual(loads, [250]);
  assert.equal(first.active, true);
  assert.equal(storage.get('bilitv.quality.live'), '0');
  assert.match(JSON.stringify(tree.toJSON()), /继续播放当前画质/);
});

test('a manual live choice wins over a pending automatic upgrade', async (t) => {
  let complete;
  const { tree, first, requests, loads, step } = await liveFixture(t, (n) =>
    n === 2
      ? new Promise((resolve) => {
          complete = resolve;
        })
      : liveSource(250),
  );
  await step(45);
  const { press } = await openQualityMenu(tree);
  await press('250');
  assert.equal(requests[1].signal.aborted, true);
  await act(async () => complete(liveSource(10000)));
  assert.deepEqual(loads, [250]);
  assert.equal(first.active, true);
  assert.equal(storage.get('bilitv.quality.live'), '250');
});

test('Home immediately cancels a pending tier lookup before React unmounts the player', async (t) => {
  let complete;
  const { releaseForBackground } = require('../src/media/lifetime');
  const { tree, first, requests, loads, step } = await liveFixture(
    t,
    (n) =>
      n === 1
        ? liveSource(250)
        : new Promise((resolve) => {
            complete = resolve;
          }),
    0,
  );
  await step(2);
  const { press } = await openQualityMenu(tree);
  await press('10000');
  await act(async () => releaseForBackground());
  assert.equal(requests[1].signal.aborted, true);
  await act(async () => complete(liveSource(10000)));
  assert.equal(first.active, false);
  assert.deepEqual(loads, [250]);
  assert.equal(storage.get('bilitv.quality.live'), '0');
});

test('reselecting a live tier keeps the working backup line and does not fabricate progress', () => {
  const { LiveRecovery } = require('../src/media/liveRecovery');
  const state = new LiveRecovery();
  state.reset(0);
  state.received(liveSource(250).live, 0);
  state.retry();
  const next = liveSource(250, 'backup').live;
  state.received(next, 1000);
  state.tick(2000, 1, false, true);
  state.reselect(10000, next, 3000);
  assert.deepEqual(state.hosts, ['primary.invalid', 'backup.invalid']);
  assert.equal(state.target, 250);
  assert.deepEqual(state.checkpoint(3000), {
    host: 'backup.invalid',
    savedAt: 3000,
    preferred: 10000,
    actual: 250,
    setting: 10000,
    format: 'fmp4',
  });
  state.tick(4000, 1, false, true);
  assert.equal(state.checkpoint(5100), undefined);
  assert.equal(state.tick(12000, 1, false, true), 'stalled');
});

test('a failed manual upgrade returns to the working HLS container and line before trying TS', async (t) => {
  const { tree, first, requests, loads, step } = await liveFixture(
    t,
    (n) => {
      if (n === 2) return liveSource(10000, 'higher');
      const lower = liveSource(250, 'working');
      lower.live.line = 2;
      return lower;
    },
    0,
  );
  await step(4);
  const { press } = await openQualityMenu(tree);
  await press('10000');
  assert.equal(first.active, false);
  await mediaError(players.at(-1));
  await act(async () => t.mock.timers.tick(500));
  assert.deepEqual(loads, [250, 10000, 250]);
  assert.equal(requests[2].q, 250);
  assert.equal(requests[2].format, 'fmp4');
  assert.equal(requests[2].recentHost, 'working.invalid');
  assert.deepEqual(requests[2].hosts, []);
  assert.equal(storage.get('bilitv.quality.live'), '10000');
  const menu = await openQualityMenu(tree);
  assert.match(menu.text, /首选画质 10000 · 当前画质 250 · 线路 2\/2/);
  assert.equal(players.filter((p) => p.active).length, 1);
});

test('a working intermediate tier retires the previous route after 30 stable seconds', () => {
  const { LiveRecovery } = require('../src/media/liveRecovery');
  const state = new LiveRecovery();
  state.reset(150);
  state.received(liveSource(150, 'old').live, 0);
  state.reset(10000, true);
  state.received(liveSource(250).live, 1000);
  for (let t = 1; t <= 30; t++) state.tick(1000 + t * 1000, t, false, true);
  state.retry();
  assert.equal(state.target, 250);
  assert.equal(state.recentHost, undefined);
  assert.deepEqual(state.hosts, ['primary.invalid']);
});

test('live AV1 delivery considers acceleration and keeps the room offers and sole routes', async (t) => {
  const media = require('@amazon-devices/react-native-w3cmedia');
  let efficient = false;
  const caps = t.mock.method(media, 'decodingInfo', async ({ video }) => {
    assert.match(video.contentType, /av01/);
    return { supported: true, powerEfficient: efficient };
  });
  let offers;
  const codec = (codec_name, current_qn) => ({
    codec_name,
    current_qn,
    accept_qn: [10000, 400, 250],
    base_url: '/video.m3u8',
    url_info: [{ host: 'https://' + codec_name + '.invalid', extra: '?ticket=live' }],
  });
  const request = t.mock.method(global, 'fetch', async () => ({
    ok: true,
    json: async () => ({
      code: 0,
      data: {
        live_status: 1,
        playurl_info: {
          playurl: { stream: [{ format: [{ format_name: 'fmp4', codec: offers }] }] },
        },
      },
    }),
  }));
  async function pick(q) {
    return (await api.playback({ roomId: 7 }, new AbortController().signal, q)).live;
  }
  offers = [codec('avc', 250), codec('av1', 400)];
  assert.equal((await pick(0)).qn, 250);
  assert.equal(caps.mock.callCount(), 0);
  const safe = await pick(400);
  assert.equal(safe.qn, 250);
  assert.equal(safe.url, 'https://avc.invalid/video.m3u8?ticket=live');
  assert.deepEqual(
    safe.accept.map((x) => x.qn),
    [10000, 400, 250],
  );
  assert.equal(request.mock.callCount(), 2);
  efficient = true;
  assert.equal((await pick(400)).url, 'https://av1.invalid/video.m3u8?ticket=live');
  efficient = false;
  offers.push(codec('hevc', 400));
  assert.equal((await pick(400)).url, 'https://hevc.invalid/video.m3u8?ticket=live');
  offers = [codec('av1', 400)];
  assert.equal((await pick(400)).qn, 400);
  offers.push(codec('avc', 250));
  caps.mock.mockImplementation(async () => {
    throw Error('unavailable');
  });
  assert.equal((await pick(400)).qn, 250);
  assert.equal(request.mock.callCount(), 6);
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let began;
  const checking = new Promise((resolve) => {
    began = resolve;
  });
  caps.mock.mockImplementation(() => {
    began();
    return new Promise(() => {});
  });
  const slow = pick(400);
  await checking;
  t.mock.timers.tick(500);
  assert.equal((await slow).qn, 250);
  assert.equal(request.mock.callCount(), 7);
});
