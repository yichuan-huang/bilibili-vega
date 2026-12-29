const test = require('node:test');
const assert = require('node:assert/strict');
const { act, mount, unmount, players, events, storage, rn } = require('./tv.cjs');
const api = require('../api');
const Player = require('../Player').default;
require('../index');

function appFixture(t) {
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

function liveSource(qn, host = 'primary') {
  return {
    live: {
      url: 'https://' + host + '.invalid/live.m3u8',
      qn,
      line: 1,
      lines: 2,
      accept: [10000, 250, 150].map((qn) => ({ qn, label: String(qn) })),
    },
  };
}
async function liveFixture(t, fetchSource, preference = 10000) {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'], now: 100000 });
  storage.clear();
  storage.set('bilitv.quality.live', String(preference));
  t.mock.method(api, 'data', async () => ({ room_id: 42, live_status: 1 }));
  t.mock.method(api, 'roomOffline', async () => false);
  t.mock.method(api, 'signed', async () => ({}));
  const requests = [];
  t.mock.method(api, 'playback', async (item, signal, q, compat, hosts = []) => {
    requests.push({ q, hosts: [...hosts], signal });
    return fetchSource(requests.length, signal);
  });
  const loads = [];
  const adapt = require('../src/media/adaptive');
  t.mock.method(adapt, 'attachAdaptive', async (v, source) => {
    loads.push(source.live.qn);
    v.readyState = 4;
    return { options: [] };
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
  return { first, loads, requests, step, tree };
}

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
  const { requests } = await liveFixture(t, () => liveSource(250), 0);
  await act(async () => t.mock.timers.tick(12000));
  await act(async () => t.mock.timers.tick(600));
  assert.equal(requests.length, 2);
  assert.deepEqual(requests[1].hosts, ['primary.invalid']);
  assert.equal(storage.get('bilitv.quality.live'), '0');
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
