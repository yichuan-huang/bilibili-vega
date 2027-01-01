const test = require('node:test');
const assert = require('node:assert/strict');
const { act, mount, unmount, storage, events, players, sockets, native, rn } = require('./tv.cjs');

// A local test run keeps the working tree intact. Docker tests the real
// staged entry, manifest and autolinking configuration instead.
const staged = process.env.VEGA_PROFILE === 'viewer';
if (!staged) {
  require('../src/profile.viewer');
  require.cache[require.resolve('../src/profile')] =
    require.cache[require.resolve('../src/profile.viewer')];
}
require('../index');
const api = require('../api');
const adaptive = require('../src/media/adaptive');

function labels(tree) {
  return tree.root.findAllByType('Pressable').map((button) =>
    button
      .findAllByType('Text')
      .map((node) => node.children.join(''))
      .join(''),
  );
}

async function press(tree, name) {
  const index = labels(tree).indexOf(name);
  assert.ok(index >= 0, name);
  await act(async () => tree.root.findAllByType('Pressable')[index].props.onPress());
}

function noOptionalModules() {
  for (const id of [
    '../src/features',
    '../cast/receiver',
    '../cast/useReceiver',
    '../cast/metadata',
    '../liveChat',
    '../TimedComments',
    '../MaskedComments',
    '../upstream/danmakuSegments',
    '../upstream/maskSegments',
    '../src/media/progressive',
    '../src/media/progressiveSeek',
  ]) {
    assert.equal(require.cache[require.resolve(id)], undefined, id);
  }
}

test('the viewer has no optional modules, native cast entry, SVG dependency or direct URL playback', async (t) => {
  assert.equal(require('../src/profile').extras, null);
  if (staged) {
    const cfg = require('../react-native.config.js');
    const table = cfg.dependency.platforms.kepler.autolink;
    assert.deepEqual(Object.keys(table), ['BiliMemory']);
    assert.deepEqual(table.BiliMemory.turbomodules, ['BiliMemory']);
    assert.doesNotMatch(require('node:fs').readFileSync('manifest.toml', 'utf8'), /\.svg_/);
    // The Vega player still needs an XML parser for DASH without SVG masks.
    assert.ok(require('../package.json').dependencies['@xmldom/xmldom']);
    for (const dep of ['@amazon-devices/react-native-svg', 'events', 'mp4box', 'pako']) {
      assert.ok(!Object.hasOwn(require('../package.json').dependencies, dep));
    }
  }
  const request = t.mock.method(global, 'fetch');
  const item = { directUrl: 'https://example.invalid/clip.mp4', title: 'Fixture' };
  await assert.rejects(api.playback(item, new AbortController().signal), /Casting is not included/);
  assert.equal(request.mock.callCount(), 0);
  noOptionalModules();
});

async function viewer(t, initialRoom) {
  storage.clear();
  storage.set('cast.enabled', '1');
  storage.set(
    'bilitv.display',
    JSON.stringify({ lang: 'zh', filter: 'fixture', danmaku: true, mask: true }),
  );
  const requests = [];
  t.mock.method(global, 'fetch', async (url) => {
    requests.push(new URL(url).pathname);
    return {
      ok: true,
      json: async () => ({
        code: 0,
        data: url.includes('/nav') ? { isLogin: false } : { list: [] },
      }),
    };
  });
  const start = t.mock.method(native, 'start');
  if (initialRoom) {
    await require('../src/media/resume').saveSuspended('guest', {
      item: initialRoom,
      paused: false,
    });
  }
  const tree = await mount(rn.App, {});
  t.after(async () => {
    await unmount(tree);
    assert.equal(start.mock.callCount(), 0);
    assert.equal(sockets.length, 0);
    assert.ok(!requests.some((p) => /getDanmuInfo|\/dm\/|mask/i.test(p)));
    assert.equal(storage.get('cast.enabled'), '1');
    assert.equal(JSON.parse(storage.get('bilitv.display')).danmaku, true);
    noOptionalModules();
  });
  return tree;
}

test('the viewer omits cast and overlay controls without modifying saved preferences', async (t) => {
  const tree = await viewer(t);
  assert.ok(labels(tree).includes('直播'));
  assert.ok(!labels(tree).includes('投屏'));
  await press(tree, '设置');
  const text = tree.root
    .findAllByType('Text')
    .map((n) => n.children.join(''))
    .join(' ');
  assert.match(text, /精简版/);
  assert.match(text, /字幕/);
  assert.doesNotMatch(text, /弹幕|人物防挡|合并重复|透明度/);
});

for (const live of [true, false]) {
  test(
    'viewer keeps ' +
      (live ? 'live recovery and line selection' : 'DASH and subtitles') +
      ' with old overlays enabled',
    async (t) => {
      const item = live
        ? { roomId: 42, title: 'Synthetic fixture' }
        : { id: 'BV1234567890', cid: 455, aid: 442, title: 'Synthetic fixture' };
      t.mock.method(api, 'videoDetails', async () => item);
      t.mock.method(api, 'roomOffline', async () => false);
      const signed = t.mock.method(api, 'signed', async () => ({}));
      const video = { id: 16, width: 640, height: 360 };
      t.mock.method(api, 'playback', async () =>
        live
          ? {
              live: {
                url: 'https://one.invalid/a.m3u8',
                qn: 250,
                format: 'fmp4',
                line: 1,
                lines: 1,
                accept: [{ qn: 250, label: 'Fixture HD' }],
              },
            }
          : {
              dash: { duration: 90, video: [video], audio: [] },
              support: [{ quality: 16, new_description: 'Fixture SD' }],
            },
      );
      t.mock.method(adaptive, 'attachAdaptive', async (v) => {
        v.readyState = 4;
        return {
          video: live ? undefined : video,
          options: live ? [] : [16],
          player: { isBuffering: () => false },
        };
      });
      const memory = require('./tv.cjs').mocks['./src/NativeBiliMemory'];
      const trim = t.mock.method(memory, 'releaseFreePages');
      const files = t.mock.method(memory, 'releaseIdleMediaFiles');
      const tree = await viewer(t, live ? item : undefined);
      if (!live)
        await act(async () =>
          events.emit('url', { url: 'pkg://com.yichuanhuang.bilibilivega.main?bvid=BV1234567890' }),
        );
      assert.ok(players.at(-1)?.active);
      assert.equal(signed.mock.callCount(), 0);
      await act(async () => events.emit('remote', { eventType: 'up', eventKeyAction: 0 }));
      assert.ok(labels(tree).includes(live ? '切换线路' : '字幕'));
      assert.doesNotMatch(labels(tree).join(' '), /弹幕|聊天栏/);
      await press(tree, '画质');
      assert.ok(labels(tree).includes(live ? 'Fixture HD' : 'Fixture SD'));
      await act(async () => events.emit('change', 'background'));
      assert.equal(players.at(-1).active, false);
      assert.equal(trim.mock.calls.filter((c) => c.arguments[0] === true).length, live ? 1 : 0);
      assert.equal(files.mock.callCount(), live ? 1 : 0);
      if (live) {
        await act(async () => events.emit('change', 'active'));
        assert.ok(players.at(-1).active);
      }
    },
  );
}

async function liveCleanup(t) {
  const calls = [];
  const memory = require('./tv.cjs').mocks['./src/NativeBiliMemory'];
  t.mock.method(memory, 'releaseFreePages', (afterLive) => {
    calls.push(afterLive);
    return true;
  });
  t.mock.method(memory, 'releaseIdleMediaFiles', () => {
    calls.push('files');
    return true;
  });
  t.mock.method(api, 'roomOffline', async () => false);
  t.mock.method(api, 'playback', async () => ({
    live: {
      url: 'https://example.invalid/a.m3u8',
      qn: 250,
      format: 'fmp4',
      line: 1,
      lines: 1,
      accept: [{ qn: 250, label: 'Fixture HD' }],
    },
  }));
  t.mock.method(adaptive, 'attachAdaptive', async (video) => {
    video.readyState = 4;
    return { options: [], player: { isBuffering: () => false } };
  });
  await viewer(t, { roomId: 42, title: 'Synthetic live' });
  assert.ok(players.at(-1)?.active);
  assert.equal(players.at(-1).paused, false);
  return calls;
}

test('viewer waits for a quiet library before asking for live page release once', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const calls = await liveCleanup(t);
  await act(async () => events.emit('memoryWarning'));
  assert.deepEqual(calls, [false]);
  await act(async () => events.emit('hardwareBackPress'));
  await act(async () => t.mock.timers.tick(2200));
  await act(async () => events.emit('remote', { eventType: 'right', eventKeyAction: 0 }));
  await act(async () => t.mock.timers.tick(2299));
  assert.deepEqual(calls, [false]);
  await act(async () => t.mock.timers.tick(1));
  assert.deepEqual(calls, [false, false, true]);
  await act(async () => t.mock.timers.tick(10000));
  assert.deepEqual(calls, [false, false, true]);
  await act(async () => events.emit('change', 'background'));
  assert.deepEqual(calls, [false, false, true, false, true, 'files']);
  await act(async () => events.emit('change', 'active'));
  await act(async () => events.emit('change', 'background'));
  assert.deepEqual(calls, [false, false, true, false, true, 'files', false]);
});

test('viewer skips late file cleanup after a quick return to the grid', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const calls = await liveCleanup(t);
  await act(async () => events.emit('hardwareBackPress'));
  await act(async () => t.mock.timers.tick(2300));
  let resolve;
  const pending = new Promise((done) => {
    resolve = done;
  });
  t.mock.method(require('../src/imageCache'), 'clearDecodedImages', () => pending);
  await act(async () => events.emit('change', 'background'));
  await act(async () => events.emit('change', 'active'));
  await act(async () => resolve());
  assert.deepEqual(calls, [false, true, false]);
});

test('viewer can resume live playback if idle file release is unavailable', async (t) => {
  const calls = await liveCleanup(t);
  const memory = require('./tv.cjs').mocks['./src/NativeBiliMemory'];
  memory.releaseIdleMediaFiles.mock.mockImplementation(() => {
    throw Error('private details');
  });
  const log = t.mock.method(console, 'warn', () => {});
  await act(async () => events.emit('change', 'background'));
  await act(async () => events.emit('change', 'active'));
  assert.ok(players.at(-1)?.active);
  assert.equal(players.at(-1).paused, false);
  assert.deepEqual(calls, [false, true]);
  assert.deepEqual(
    log.mock.calls.map((c) => c.arguments),
    [['Media file release unavailable']],
  );
});

test('viewer input during live teardown invalidates the expired quiet timer', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const calls = await liveCleanup(t);
  let finish;
  const pending = new Promise((done) => {
    finish = done;
  });
  const release = t.mock.method(
    require('../src/media/lifetime'),
    'pendingMediaRelease',
    () => pending,
  );
  await act(async () => events.emit('hardwareBackPress'));
  await act(async () => t.mock.timers.tick(2300));
  assert.equal(release.mock.callCount(), 1);
  await act(async () => events.emit('remote', { eventType: 'left', eventKeyAction: 0 }));
  await act(async () => finish());
  await act(async () => t.mock.timers.tick(2299));
  assert.deepEqual(calls, []);
  await act(async () => t.mock.timers.tick(1));
  assert.deepEqual(calls, [false, true]);
});

async function startVideo(t) {
  const item = { id: 'BV1234567890', cid: 455, aid: 442, title: 'Synthetic VOD' };
  t.mock.method(api, 'videoDetails', async () => item);
  api.playback.mock.mockImplementation(async () => ({
    dash: { duration: 90, video: [{ id: 16, width: 640, height: 360 }], audio: [] },
    support: [{ quality: 16, new_description: 'Fixture SD' }],
  }));
  await act(async () =>
    events.emit('url', { url: 'pkg://com.yichuanhuang.bilibilivega.main?bvid=BV1234567890' }),
  );
  assert.ok(players.at(-1)?.active);
}

test('viewer discards a prior live file request when a video starts', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const calls = await liveCleanup(t);
  await act(async () => events.emit('hardwareBackPress'));
  await act(async () => t.mock.timers.tick(2300));
  await startVideo(t);
  await act(async () => events.emit('change', 'background'));
  assert.deepEqual(calls, [false, true, false]);
});

test('viewer video after a quick live exit retains the five-second wait', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const calls = await liveCleanup(t);
  await act(async () => events.emit('hardwareBackPress'));
  await act(async () => t.mock.timers.tick(2200));
  await startVideo(t);
  await act(async () => events.emit('hardwareBackPress'));
  await act(async () => t.mock.timers.tick(4999));
  assert.deepEqual(calls, []);
  await act(async () => t.mock.timers.tick(1));
  assert.deepEqual(calls, [false]);
});

test('viewer Home during a quick Back waits for the retired live player', async (t) => {
  const calls = await liveCleanup(t);
  let resolve;
  const pending = new Promise((done) => {
    resolve = done;
  });
  t.mock.method(require('../src/media/lifetime'), 'pendingMediaRelease', () => pending);
  await act(async () => events.emit('hardwareBackPress'));
  await act(async () => events.emit('change', 'background'));
  assert.deepEqual(calls, [false]);
  await act(async () => resolve());
  await act(async () => events.emit('change', 'background'));
  assert.deepEqual(calls, [false, true, 'files']);
});

test('viewer cancels delayed live cleanup if playback returns before release settles', async (t) => {
  const calls = await liveCleanup(t);
  let resolve;
  const pending = new Promise((done) => {
    resolve = done;
  });
  t.mock.method(require('../src/media/lifetime'), 'pendingMediaRelease', () => pending);
  await act(async () => events.emit('change', 'background'));
  await act(async () => events.emit('change', 'active'));
  await act(async () => resolve());
  assert.ok(players.at(-1)?.active);
  assert.equal(players.at(-1).paused, false);
  assert.deepEqual(calls, [false]);
});
