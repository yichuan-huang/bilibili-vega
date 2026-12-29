const test = require('node:test');
const assert = require('node:assert/strict');
const { act, mount, unmount, events, players, sockets, native } = require('./tv.cjs');
const Player = require('../Player').default;
const { createCommentSchedule } = require('../src/media/danmaku');
const { useLiveChat } = require('../liveChat');
const { cast, controls, startReceiver, stopReceiver } = require('../cast/receiver');
const api = require('../api');
test('20 media mount, playback and exit cycles release all commands and native players', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
  for (let i = 0; i < 20; i++) {
    const tree = await mount(Player, {
      item: { title: 'Clip', directUrl: 'https://example.invalid/' + i + '.mp4', format: 'mp4' },
      close() {},
      s: 1,
      play() {},
    });
    assert.equal(players.filter((p) => p.active).length, 1);
    const v = players.at(-1);
    await act(async () => {
      v.currentTime = 10;
      v.dispatchEvent(new Event('timeupdate'));
    });
    await unmount(tree);
    assert.equal(players.filter((p) => p.active).length, 0);
    assert.equal(controls.listenerCount('command'), 0);
    assert.equal(events.eventNames().length, 0);
    assert.equal(global.gmedia ?? null, null);
    await act(async () => t.mock.timers.tick(36000));
  }
});
test('late room response and stale socket callbacks cannot restart chat', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
  let resolve;
  api.data = async (_, p) =>
    p.id === 1
      ? new Promise((done) => {
          resolve = done;
        })
      : { room_id: p.id };
  api.signed = async () => ({
    host_list: [{ host: 'chat.bilibili.com', wss_port: 443 }],
    token: 'fixture',
  });
  const tree = await mount(() => {
    useLiveChat(1, true);
    return null;
  });
  await unmount(tree);
  const live = await mount(() => {
    useLiveChat(2, true);
    return null;
  });
  const socket = sockets.at(-1),
    late = socket.onmessage;
  await act(async () => resolve({ room_id: 1 }));
  assert.equal(sockets.length, 1);
  await unmount(live);
  await act(async () => {
    late({ data: new Uint8Array([]) });
    t.mock.timers.tick(120000);
  });
  assert.equal(sockets.length, 1);
  assert.equal(socket.readyState, 3);
});
test('receiver releases peers and timers and does not advertise after stop', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
  let packets = 0,
    closed = 0;
  native.sendUdp = () => {
    packets++;
    return true;
  };
  native.poll = () => 'O 9 192.168.0.3';
  native.closePeer = () => closed++;
  startReceiver('sample', assert.fail);
  t.mock.timers.tick(125);
  stopReceiver();
  assert.ok(packets > 0);
  assert.equal(closed, 1);
  assert.equal(cast.sessions.size, 0);
  const count = packets;
  t.mock.timers.tick(30000);
  assert.equal(packets, count);
});
test('30 minutes of virtual live messages preserve bounds and expire', () => {
  const tracks = createCommentSchedule(6, 6, 'ignored', true);
  let peak = 0;
  for (let i = 0; i < 1800; i++) {
    const batch = Array.from({ length: 30 }, (_, j) => ({
      id: i * 30 + j + 1,
      mode: 1,
      time: i * 1000,
      text: 'message' + j,
      user: 'fixture',
    }));
    tracks.addLive(batch, i);
    peak = Math.max(peak, tracks.at(i).length);
  }
  assert.ok(peak <= 6);
  assert.equal(tracks.at(1810).length, 0);
});
