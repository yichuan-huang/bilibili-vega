const test = require('node:test');
const assert = require('node:assert/strict');
const { act, mount, unmount, players, sockets, events, storage } = require('./tv.cjs');
const React = require('react');
const api = require('../api');
const prefs = require('../preferences');
const Login = require('../Login').default;
const Library = require('../Library').default;
const Player = require('../Player').default;
const { useLiveChat } = require('../liveChat');
const { representations } = require('../src/media/adaptive');
const { controls } = require('../cast/receiver');

test('guest, QR expiry, verified login and logout use the native session', async (t) => {
  let logged = false;
  global.fetch = async (url) => ({
    ok: true,
    json: async () => ({
      code: 0,
      data: url.includes('generate')
        ? { url: 'https://example.invalid', qrcode_key: 'sample' }
        : url.includes('poll')
          ? { code: 86038 }
          : { isLogin: logged, mid: 9, uname: 'Mock' },
    }),
  });
  assert.equal(await api.restoreSession(), false);
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const tree = await mount(Login, { s: 1, close() {}, onAuth() {} });
  await act(async () => t.mock.timers.tick(2500));
  assert.match(JSON.stringify(tree.toJSON()), /二维码已过期/);
  await unmount(tree);
  logged = true;
  assert.equal(await api.confirmSession(), true);
  assert.equal(api.account().mid, 9);
  logged = false;
  await api.logout();
  assert.equal(api.account(), null);
});
test('saved positions are isolated by account and part', async () => {
  const item = { id: 'BV1234567890', cid: 21, title: 'Sample' };
  await Promise.all([
    prefs.saveProgress(item, 23, 90, false, '9'),
    prefs.saveProgress({ ...item, cid: 22 }, 40, 90, false, '9'),
  ]);
  assert.deepEqual(
    (await prefs.readSetting('recent.9', [])).map((v) => v.startAt),
    [40, 23],
  );
  assert.deepEqual(await prefs.readSetting('recent.guest', []), []);
});
test('return to the focused card on the same page', async () => {
  const rows = [
    { title: 'A', id: 'a' },
    { title: 'B', id: 'b' },
  ];
  let view = { kind: 'popular', page: 2, title: 'Popular', focus: 0 };
  const props = {
    s: 1,
    view,
    cols: 3,
    scope: 'guest',
    cache: {
      current: {
        key: JSON.stringify(['popular', null, null, 2, 3, 'guest', null, null, null]),
        result: { rows, more: false },
      },
    },
    setView: (v) => {
      view = v;
    },
    play() {},
  };
  const tree = await mount(Library, props);
  await act(async () =>
    tree.root
      .findAllByType('Pressable')
      .filter((p) => p.props.onLongPress)[1]
      .props.onPress(),
  );
  await unmount(tree);
  assert.equal(view.page, 2);
  const back = await mount(Library, { ...props, view });
  assert.equal(
    back.root.findAllByType('Pressable').filter((p) => p.props.onLongPress)[1].props
      .hasTVPreferredFocus,
    true,
  );
  await unmount(back);
});
function liveGrid(page = 1, focus = 0, cols = 3) {
  const rows = Array.from({ length: 4 * cols }, (_, i) => ({
    title: 'Room ' + i,
    roomId: i + 1,
    image: 'https://example.invalid/bfs/' + page + '/' + i,
  }));
  return {
    s: 1,
    cols,
    scope: 'guest',
    view: { kind: 'live', page, title: 'Live', focus },
    setView() {},
    cache: {
      current: {
        key: JSON.stringify(['live', null, null, page, cols, 'guest', null, null, null]),
        result: { rows, more: true },
      },
    },
  };
}

test('oversized live pages keep every focus target but load covers as rows are reached', async () => {
  const tree = await mount(Library, liveGrid());
  const cards = () => tree.root.findAllByType('Pressable').filter((p) => p.props.onLongPress);
  const covers = () => tree.root.findAllByType('Cover');
  try {
    assert.equal(cards().length, 12);
    assert.equal(covers().length, 6);
    assert.deepEqual(covers()[0].props.source, {
      uri: 'https://example.invalid/bfs/1/0@480w_267h_1c.jpg',
      cache: 'web',
    });
    const first = cards()[0];
    const cover = covers()[0];
    await act(async () => cards()[3].props.onFocus());
    assert.equal(covers().length, 9);
    await act(async () => cards()[6].props.onFocus());
    assert.equal(covers().length, 12);
    await act(async () => cards()[0].props.onFocus());
    assert.equal(covers().length, 12);
    assert.equal(cards()[0], first);
    assert.equal(covers()[0], cover);
    await act(async () => tree.update(React.createElement(Library, liveGrid(2))));
    assert.equal(covers().length, 6);
    assert.ok(covers().every((p) => p.props.source.uri.includes('/bfs/2/')));
  } finally {
    await unmount(tree);
  }
});

test('restored focus and scrolling can reveal covers beyond the initial two rows', async () => {
  const tree = await mount(Library, liveGrid(1, 7));
  try {
    const active = tree.root.findAllByType('Pressable').find((p) => p.props.hasTVPreferredFocus);
    assert.ok(active.findByType('Cover').props.source.uri.includes('/bfs/1/7@'));
    await act(async () => tree.update(React.createElement(Library, liveGrid(2, 0, 2))));
    assert.equal(tree.root.findAllByType('Cover').length, 4);
    await act(async () =>
      tree.root
        .findByType('ScrollView')
        .props.onScroll({ nativeEvent: { contentOffset: { y: 824 } } }),
    );
    assert.equal(tree.root.findAllByType('Cover').length, 8);
    await act(async () => tree.update(React.createElement(Library, liveGrid(3, 0, 4))));
    assert.equal(tree.root.findAllByType('Cover').length, 12);
    const scrolled = liveGrid(4);
    scrolled.view.scrollY = 412;
    await act(async () => tree.update(React.createElement(Library, scrolled)));
    assert.equal(tree.root.findAllByType('Cover').length, 9);
  } finally {
    await unmount(tree);
  }
});

test('two rows of cards leave room for focus movement with live controls and larger text', async () => {
  const { Display, defaults } = require('../presentation');
  async function coverHeight(kind, cols, ui) {
    const view = { kind, page: 1, title: 'Sample', focus: 0 };
    const rows = Array.from({ length: 2 * cols }, (_, i) => ({
      title: 'Card ' + i,
      id: String(i),
    }));
    const cache = {
      current: {
        key: JSON.stringify([kind, null, null, 1, cols, 'guest', null, null, null]),
        result: { rows, more: true },
      },
    };
    const tree = await mount(Display.Provider, {
      value: { prefs: { ...defaults, ui } },
      children: React.createElement(Library, { s: 1, view, cols, scope: 'guest', cache }),
    });
    try {
      const cards = tree.root.findAllByType('Pressable').filter((p) => p.props.onLongPress);
      assert.equal(cards.length, 2 * cols);
      return cards[0].findAllByType('View')[0].props.style.height;
    } finally {
      await unmount(tree);
    }
  }
  // On a 1080p guest the title and controls end at y=220 on Live.
  // Both caption blocks measured 84 pixels, with a 16 pixel row gap.
  const live = await coverHeight('live', 3, 1);
  assert.ok(220 + 2 * (live + 84) + 16 <= 1030);
  assert.ok(live >= 300);
  for (const kind of ['region', 'up']) assert.equal(await coverHeight(kind, 3, 1), live);
  assert.equal(await coverHeight('live', 2, 1), live);
  assert.ok((await coverHeight('popular', 2, 1)) <= 339);
  assert.ok((await coverHeight('popular', 3, 1)) > live);
  assert.equal(await coverHeight('live', 4, 1), await coverHeight('popular', 4, 1));
  assert.ok((await coverHeight('live', 3, 1.3)) < live);
  assert.ok((await coverHeight('live', 3, 0.85)) >= live);
});
test('Back mounts the preferred cached card before a direction key can reach the header', async () => {
  const { create } = require('react-test-renderer');
  const view = { kind: 'popular', page: 2, title: 'Popular', focus: 1 };
  const rows = [
    { title: 'First', id: 'a' },
    { title: 'Saved', id: 'b' },
  ];
  const cache = {
    current: {
      key: JSON.stringify(['popular', null, null, 2, 3, 'guest', null, null, null]),
      result: { rows, more: false },
    },
  };
  const snapshot = async (scope) => {
    let tree;
    const commits = [];
    const onRender = () => {
      const cards = tree.root.findAllByType('Pressable').filter((p) => p.props.onLongPress);
      commits.push(cards.map((p) => Boolean(p.props.hasTVPreferredFocus)));
    };
    await act(async () => {
      tree = create(
        React.createElement(
          React.Profiler,
          { id: 'grid', onRender },
          React.createElement(Library, { s: 1, view, cols: 3, scope, cache }),
        ),
      );
    });
    await unmount(tree);
    return commits;
  };
  assert.deepEqual((await snapshot('guest'))[0], [false, true]);
  assert.deepEqual((await snapshot('other'))[0], []);
});
test('DASH prioritizes compatible tracks and preserves the high quality choice', () => {
  const rep = {
    baseUrl: 'https://example.invalid',
    codecs: 'avc1',
    width: 1920,
    height: 1080,
    init: '0-99',
    index: '100-150',
  };
  const result = representations({
    video: [
      { ...rep, id: 80 },
      { ...rep, id: 116 },
      { ...rep, id: 127, width: 7680 },
    ],
    audio: [
      { ...rep, bandwidth: 20 },
      { ...rep, bandwidth: 30 },
    ],
  });
  assert.deepEqual(
    result.video.map((x) => x.id),
    [116, 80],
  );
  assert.equal(result.audio[0].bandwidth, 30);
});
test('a cast player releases media, commands and back handlers on exit', async () => {
  require('../cast/receiver').cast.activeKey = 1;
  const tree = await mount(Player, {
    item: { directUrl: 'https://example.invalid/a.mp4', format: 'mp4', castKey: 1, title: 'Cast' },
    s: 1,
    close() {},
    play() {},
  });
  const video = players.at(-1);
  assert.equal(video.active, true);
  assert.equal(video.paused, false);
  await act(async () => controls.emit('command', { type: 'pause' }));
  assert.equal(video.paused, true);
  await unmount(tree);
  assert.equal(video.active, false);
  assert.equal(controls.listenerCount('command'), 0);
  assert.equal(events.listenerCount('hardwareBackPress'), 0);
});
test('leaving a live room cancels a pending reconnect', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
  api.data = async () => ({ room_id: 7 });
  api.signed = async () => ({
    host_list: [{ host: 'chat.bilibili.com', wss_port: 443 }],
    token: 'mock',
  });
  const tree = await mount(() => {
    useLiveChat(7, true);
    return null;
  });
  const socket = sockets.at(-1);
  await act(async () => socket.onerror());
  assert.equal(socket.readyState, 3);
  const count = sockets.length;
  await unmount(tree);
  await act(async () => t.mock.timers.tick(30000));
  assert.equal(sockets.length, count);
});

test('new package defaults to Chinese, preserves system preference and waits on VOD resume', async (t) => {
  const { rn } = require('./tv.cjs');
  require('../index');
  const { defaults, message } = require('../presentation');
  assert.equal(defaults.lang, 'zh');
  assert.equal(message('resume', 'es'), 'Seguir viendo');
  t.mock.method(api, 'videoDetails', async (item) => ({ ...item, cid: 7 }));
  t.mock.method(api, 'playback', async () => ({
    parts: [{ url: 'https://example.invalid/sample.mp4', seconds: 60 }],
  }));
  storage.set('cast.enabled', '0');
  global.fetch = async (url) => ({
    ok: true,
    json: async () => ({ code: 0, data: url.includes('nav') ? { isLogin: false } : { list: [] } }),
  });
  const tree = await mount(rn.App, {});
  const { cast } = require('../cast/receiver');
  await act(async () => cast.emitter.emit('intent', { type: 'play', bvid: 'BV1234567890' }));
  await act(async () =>
    events.emit('url', { url: 'pkg://com.yichuanhuang.bilibilivega.main?bvid=BV1234567890' }),
  );
  assert.equal(players.at(-1).active, true);
  await act(async () => events.emit('change', 'background'));
  assert.equal(players.at(-1).active, false);
  const count = players.length;
  await act(async () => events.emit('change', 'active'));
  assert.equal(players.length, count);
  assert.match(JSON.stringify(tree.toJSON()), /继续观看/);
  await act(async () => tree.root.findAllByType('Pressable')[0].props.onPress());
  assert.equal(players.length, count + 1);
  await unmount(tree);
  assert.equal(players.at(-1).active, false);
  storage.delete('cast.enabled');
});

test('live recovery rotates then lowers quality and restores the preferred choice after stability', () => {
  const { LiveRecovery } = require('../src/media/liveRecovery');
  const state = new LiveRecovery();
  const offer = (qn, host) => ({
    url: 'https://' + host + '.invalid/stream',
    qn,
    accept: [80, 80, 64, 32].map((qn) => ({ qn, label: String(qn) })),
  });
  state.reset(80);
  state.received(offer(80, 'a'), 0);
  assert.equal(state.retry(), 500);
  assert.equal(state.target, 80);
  state.received(offer(80, 'b'), 1000);
  state.retry();
  assert.equal(state.target, 64);
  assert.equal(state.preferred, 80);
  state.received(offer(64, 'c'), 2000);
  for (let i = 1; i < 45; i++) assert.equal(state.tick(2000 + 1000 * i, i, false, true), 'idle');
  assert.equal(state.tick(47000, 45, false, true), 'probe');
  assert.equal(state.target, 64);
  assert.equal(state.confirmUpgrade(80), true);
  assert.equal(state.target, 80);
  state.retry();
  assert.equal(state.target, 64);
  state.reset(32);
  assert.equal(state.preferred, 32);
  for (let i = 0; i < 7; i++) state.retry();
  assert.equal(state.retry(), null);
});
test('a transient media error can recover the preferred live tier after healthy playback', () => {
  const { LiveRecovery } = require('../src/media/liveRecovery');
  const state = new LiveRecovery();
  const offer = (qn) => ({
    url: 'https://edge.invalid/stream',
    qn,
    accept: [80, 64].map((qn) => ({ qn, label: String(qn) })),
  });
  state.reset(80);
  state.received(offer(80), 0);
  assert.equal(state.retry(true), 500);
  assert.equal(state.target, 64);
  assert.equal(state.preferred, 80);
  state.received(offer(64), 1000);
  for (let i = 1; i < 45; i++) assert.equal(state.tick(1000 + i * 1000, i, false, true), 'idle');
  assert.equal(state.tick(46000, 45, false, true), 'probe');
  assert.equal(state.confirmUpgrade(80), true);
  state.received(offer(80), 47000);
  assert.equal(state.retry(true), 500);
  assert.equal(state.target, 64);
  state.received(offer(64), 48000);
  for (let i = 1; i < 90; i++) assert.equal(state.tick(48000 + i * 1000, i, false, true), 'idle');
  assert.equal(state.tick(138000, 90, false, true), 'probe');
});
test('a pause or intermittent buffering cannot replenish live decoder retries', () => {
  const { LiveRecovery } = require('../src/media/liveRecovery');
  const state = new LiveRecovery();
  const floor = { url: 'https://edge.invalid/stream', qn: 64, accept: [] };
  state.reset(64);
  state.received(floor, 0);
  assert.equal(state.retry(true), 500);
  state.received(floor, 1000);
  state.tick(34000, 0, true, true);
  for (let i = 1; i <= 45; i++) state.tick(34000 + i * 1000, i, false, i % 8 !== 0);
  assert.equal(state.retry(true), null);
});
test('live source keeps signatures paired and rejects unsupported codecs', () => {
  const { selectLivePlayback } = require('../upstream/liveStream');
  const codec = {
    codec_name: 'avc',
    base_url: '/v',
    current_qn: 80,
    accept_qn: [64, 80],
    url_info: [
      { host: 'https://a.invalid', extra: '?a' },
      { host: 'https://b.invalid', extra: '?b' },
    ],
  };
  const data = {
    playurl_info: {
      playurl: {
        stream: [
          { format: [{ format_name: 'fmp4', codec: [{ ...codec, codec_name: 'hevc' }, codec] }] },
        ],
      },
    },
  };
  assert.equal(selectLivePlayback({ data }).hasUntriedLine, true);
  const choice = selectLivePlayback({ data }, 'fmp4', ['a.invalid']);
  assert.equal(choice.url, 'https://b.invalid/v?b');
  assert.equal(choice.line, 2);
  assert.equal(choice.hasUntriedLine, false);
  const [first, second] = codec.url_info;
  codec.url_info = [first, { ...first, extra: '?different' }, { ...second, host: 'invalid' }];
  assert.equal(selectLivePlayback({ data }).hasUntriedLine, false);
  codec.url_info.push(second);
  assert.equal(selectLivePlayback({ data }).hasUntriedLine, true);
  assert.equal(
    selectLivePlayback({ data }, 'fmp4', ['b.invalid', 'a.invalid']).hasUntriedLine,
    false,
  );
  assert.deepEqual(
    choice.accept.map((x) => x.qn),
    [80, 64],
  );
});

test('logout invalidates a delayed profile read and removes only the active account history', async () => {
  let resolve;
  const profile = {
    ok: true,
    json: async () => ({ code: 0, data: { isLogin: true, mid: 9, uname: 'Mock' } }),
  };
  global.fetch = async () => profile;
  await api.confirmSession();
  await prefs.saveSetting('recent.9', [{ title: 'sample' }]);
  await prefs.saveSetting('recent.8', [{ title: 'other' }]);
  global.fetch = () =>
    new Promise((done) => {
      resolve = done;
    });
  const stale = api.confirmSession();
  global.fetch = async () => ({ ok: true, json: async () => ({ code: -101 }) });
  await api.logout();
  resolve(profile);
  await assert.rejects(stale);
  assert.equal(api.account(), null);
  assert.deepEqual(await prefs.readSetting('recent.9', []), []);
  assert.equal((await prefs.readSetting('recent.8', [])).length, 1);
});
test('long press opens the card menu without activating playback', async () => {
  const view = { kind: 'popular', page: 1, title: 'Popular', focus: 0 };
  let plays = 0,
    menus = 0;
  const cache = {
    current: {
      key: JSON.stringify(['popular', null, null, 1, 3, 'guest', null, null, null]),
      result: { rows: [{ title: 'Item' }], more: false },
    },
  };
  const tree = await mount(Library, {
    s: 1,
    view,
    cache,
    cols: 3,
    scope: 'guest',
    setView() {},
    openMenu() {
      menus++;
    },
    play() {
      plays++;
    },
  });
  const card = tree.root.findAllByType('Pressable').find((p) => p.props.onLongPress);
  await act(async () => {
    card.props.onPressIn();
    card.props.onLongPress();
    assert.equal(menus, 0, 'the menu must not receive focus while OK is still held');
    card.props.onPressOut();
    card.props.onPress();
  });
  assert.equal(plays, 0);
  assert.equal(menus, 1);
  await act(async () => {
    card.props.onPressIn();
    card.props.onLongPress();
    card.props.onPress();
    card.props.onPressOut();
  });
  assert.equal(plays, 0);
  assert.equal(menus, 2);
  await act(async () => {
    card.props.onPressIn();
    card.props.onPressOut();
    card.props.onPress();
  });
  assert.equal(plays, 1);
  assert.equal(menus, 2);
  await unmount(tree);
});

function previewProps(image, preview = 12) {
  return {
    s: 1,
    total: 200,
    preview,
    prefs: { danmaku: false },
    extra: { shot: { image, index: [], img_x_len: 10, img_y_len: 10 } },
  };
}

async function previewLayout(tree) {
  const root = tree.root.findAllByType('View').find((v) => v.props.onLayout);
  await act(async () =>
    root.props.onLayout({ nativeEvent: { layout: { width: 1000, height: 560 } } }),
  );
}

test('seek previews move within a sheet and preserve URLs with a query', async (t) => {
  const Overlay = require('../Overlay').default;
  const images = require('@amazon-devices/react-native-fast-image');
  const clear = t.mock.method(images, 'clearMemoryCache');
  const urls = ['https://i0.hdslb.com/bfs/videoshot/test.jpg?v=1', '//test.bilivideo.com/a.jpg'];
  const tree = await mount(Overlay, previewProps(urls));
  t.after(() => unmount(tree));
  const move = (time) =>
    act(async () => tree.update(React.createElement(Overlay, previewProps(urls, time))));
  const sheet = () => tree.root.findByType('Cover');
  await previewLayout(tree);
  assert.deepEqual(sheet().props.source, { uri: urls[0], cache: 'web' });
  assert.equal(sheet().props.resizeMode, 'stretch');
  assert.equal(sheet().props.style.left, -480);
  assert.equal(sheet().props.style.top, -135);
  const first = sheet();
  const source = first.props.source;
  await move(53);
  assert.equal(sheet(), first);
  assert.equal(sheet().props.source, source);
  assert.equal(sheet().props.style.left, -720);
  assert.equal(sheet().props.style.top, -675);
  assert.equal(clear.mock.callCount(), 0);
  await move(112);
  assert.equal(sheet().props.source.uri, 'https://test.bilivideo.com/a.jpg');
  await move(null);
  assert.equal(tree.root.findAllByType('Cover').length, 0);
});

test('seek preview uses a smaller JPEG sheet and falls back once on a load error', async (t) => {
  const Overlay = require('../Overlay').default;
  const uri = 'https://images.hdslb.com/archive/videoshot.jpg';
  const tree = await mount(Overlay, previewProps([uri]));
  t.after(() => unmount(tree));
  const sheet = () => tree.root.findByType('Cover');
  assert.equal(tree.root.findAllByType('Cover').length, 0);
  await previewLayout(tree);
  assert.deepEqual(sheet().props.source, { uri: uri + '@1280w.jpg', cache: 'web' });
  const style = sheet().props.style;
  await act(async () => sheet().props.onError());
  assert.deepEqual(sheet().props.source, { uri, cache: 'web' });
  assert.deepEqual(sheet().props.style, style);
  assert.equal(sheet().props.onError, undefined);
});

test('seek preview only rewrites known sheet formats and hosts', async (t) => {
  const Overlay = require('../Overlay').default;
  const uri = 'https://images.hdslb.com/archive/videoshot.jpg';
  const tree = await mount(Overlay, previewProps([uri], null));
  t.after(() => unmount(tree));
  await previewLayout(tree);
  for (const [url, rows] of [
    [uri, 5],
    [uri + '@640w.jpg', 10],
    [uri + '#preview', 10],
    [uri.replace('hdslb', 'bilivideo'), 10],
    [uri.replace('.jpg', '.webp'), 10],
    [uri.replace('videoshot', 'cover'), 10],
  ]) {
    const props = previewProps([url]);
    props.extra.shot.img_y_len = rows;
    await act(async () => tree.update(React.createElement(Overlay, props)));
    const sheet = tree.root.findByType('Cover');
    assert.equal(sheet.props.source.uri, url);
    assert.equal(sheet.props.onError, undefined);
  }
  const other = previewProps(['https://images.hdslb.com.example.invalid/videoshot.jpg']);
  await act(async () => tree.update(React.createElement(Overlay, other)));
  assert.equal(tree.root.findAllByType('Cover').length, 0);
});

test('seek sheet cleanup follows the displayed image and never the playback clock', async (t) => {
  const Overlay = require('../Overlay').default;
  const urls = ['https://images.hdslb.com/first.jpg', 'https://images.hdslb.com/next.jpg'];
  const images = require('@amazon-devices/react-native-fast-image');
  const clear = t.mock.method(images, 'clearMemoryCache');
  const tree = await mount(Overlay, previewProps(urls, null));
  const move = (time) =>
    act(async () => tree.update(React.createElement(Overlay, previewProps(urls, time))));
  await previewLayout(tree);
  await move(22);
  await move(37);
  assert.equal(clear.mock.callCount(), 0);
  await move(102);
  assert.equal(clear.mock.callCount(), 1);
  await move(null);
  assert.equal(clear.mock.callCount(), 2);
  await move(null);
  await move(3);
  assert.equal(clear.mock.callCount(), 2);
  await unmount(tree);
  assert.equal(clear.mock.callCount(), 3);
});

test('remote preview and repeated long presses preserve the original speed', () => {
  const { SpeedHold, jump } = require('../src/media/remote');
  const hold = new SpeedHold();
  for (const rate of [1.25, 2]) {
    const media = { playbackRate: rate };
    hold.pressIn();
    hold.start(media);
    hold.start(media);
    assert.equal(media.playbackRate, 2);
    hold.stop();
    assert.equal(media.playbackRate, rate);
    assert.equal(hold.tap(), false);
    hold.pressIn();
    assert.equal(hold.tap(), true);
  }
  assert.equal(jump(3, -10, 50), 0);
  assert.equal(jump(45, 10, 50), 49);
});
test('preview cancels without seeking, OK commits exactly once and blur restores rate', async () => {
  const tree = await mount(Player, {
    item: { directUrl: 'https://example.invalid/a.mp4', format: 'mp4', title: 'Clip' },
    s: 1,
    close() {},
    play() {},
  });
  const v = players.at(-1);
  await act(async () => v.dispatchEvent(new Event('loadedmetadata')));
  await act(async () => events.emit('remote', { eventType: 'right', eventKeyAction: 0 }));
  await act(async () => events.emit('hardwareBackPress'));
  assert.equal(v.currentTime, 0);
  await act(async () => events.emit('remote', { eventType: 'right', eventKeyAction: 0 }));
  const button = tree.root.findAllByType('Pressable').find((p) => p.props.onLongPress);
  await act(async () => button.props.onPress());
  assert.equal(v.currentTime, 10);
  v.playbackRate = 1.25;
  await act(async () => button.props.onLongPress());
  assert.equal(v.playbackRate, 2);
  await act(async () => events.emit('blur'));
  assert.equal(v.playbackRate, 1.25);
  await unmount(tree);
});

test('overlap and part filtering, default opt-out and failed lookup', async () => {
  const { normalizeSegments, lookupSegments } = require('../src/media/segments');
  const rows = [
    [2, 4],
    [3, 7],
    [8, 9],
    [-1, 2],
    [9, 40],
  ].map((segment) => ({ segment, actionType: 'skip', cid: '7' }));
  assert.deepEqual(normalizeSegments(rows, 7, 10), [
    { start: 2, end: 7 },
    { start: 8, end: 9 },
  ]);
  assert.deepEqual(normalizeSegments(rows, 8, 10), []);
  let calls = 0;
  global.fetch = async (url, opts) => {
    calls++;
    assert.equal(opts.credentials, 'omit');
    throw Error('Offline');
  };
  const item = { id: 'BV1234567890', cid: 7 };
  assert.deepEqual(await lookupSegments(item, false, new AbortController().signal), []);
  assert.equal(calls, 0);
  assert.deepEqual(await lookupSegments(item, true, new AbortController().signal), []);
  assert.equal(calls, 1);
});
test('duplicate messages are filtered before grouping and lane allocation', () => {
  const { createCommentSchedule } = require('../src/media/danmaku');
  const schedule = createCommentSchedule(2, 6, 'blocked', true);
  const m = { id: 1, text: 'A', mode: 1, time: 0 };
  schedule.addVideo([
    m,
    m,
    { ...m, id: 2, time: 1 },
    { ...m, id: 3, text: 'blocked' },
    { ...m, id: 4, text: 'B' },
  ]);
  assert.deepEqual(
    schedule.at(2).map((v) => v.text),
    ['A ×2', 'B'],
  );
});
test('old phone commands are ignored and only the latest position is sent', (t) => {
  const { CastController } = require('../cast/castController');
  const cast = new CastController(),
    sent = [];
  t.mock.timers.enable({ apis: ['setTimeout'] });
  for (const id of ['A', 'B'])
    cast.attachSession({ id, sendCommand: (action, body) => sent.push({ id, action, body }) });
  cast.handleCommand('A', 'Play', '{"aid":1}');
  cast.handleCommand('B', 'Play', '{"aid":2}');
  assert.equal(cast.handleCommand('A', 'Pause', '{}'), null);
  cast.reportProgress({ duration: 100, position: 25 });
  cast.reportProgress({ duration: 100, position: 10 });
  t.mock.timers.tick(250);
  assert.deepEqual(sent, [
    { id: 'B', action: 'OnProgress', body: { duration: 100, position: 10 } },
  ]);
  cast.detachSession('B');
  assert.equal(cast.handleCommand('B', 'Play', '{"aid":5}'), null);
});
