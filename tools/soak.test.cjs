const test = require('node:test');
const assert = require('node:assert/strict');
const { act, mount, unmount, events, players, sockets, native } = require('./tv.cjs');
const Player = require('../Player').default;
const { createCommentSchedule } = require('../src/media/danmaku');
const { useLiveChat } = require('../liveChat');
const { cast, controls, startReceiver, stopReceiver } = require('../cast/receiver');
const api = require('../api');
test('a regular live playlist can reuse its first playable fMP4 fragment for metadata', () => {
  const { adaptLiveProbe, probeSegments } = require('./vega-shaka.cjs');
  const init = {};
  function playlist(count) {
    return Array.from({ length: count }, (_, i) => ({
      initSegmentReference: init,
      startTime: 12 + i,
      endTime: 13 + i,
      discontinuitySequence: 2,
      getStatus: () => 4,
      isPreload: () => false,
      isPartial: () => false,
      hasPartialSegments: () => false,
    }));
  }
  for (const size of [0, 1, 4, 5]) {
    const list = playlist(size);
    assert.equal(probeSegments(list, 4), list);
  }
  for (const size of [6, 7, 8, 13]) {
    const list = Object.freeze(playlist(size).map(Object.freeze));
    const selected = probeSegments(list, 4);
    assert.equal(selected.length, 1);
    assert.equal(selected[0], list[size - 3]);
  }
  for (const changed of [
    { initSegmentReference: null },
    { initSegmentReference: {} },
    { discontinuitySequence: 3 },
    { getStatus: () => 5 },
    { aesKey: {} },
    { isPreload: () => true },
    { isPartial: () => true },
    { hasPartialSegments: () => true },
    { startTime: 17.25 },
    { endTime: -1 },
    { endTime: Infinity },
  ]) {
    for (const index of [3, 5, 7]) {
      const list = playlist(8);
      Object.assign(list[index], changed);
      assert.equal(probeSegments(list, 4), list);
    }
  }
  init.aesKey = {};
  const encrypted = playlist(8);
  assert.equal(probeSegments(encrypted, 4), encrypted);
  assert.throws(() => adaptLiveProbe('changed parser'), /Unexpected Shaka/);
});
test('HLS refresh reuses only an unchanged full fragment from this player', () => {
  const { adaptPrefetch, matchPrefetch } = require('./vega-shaka.cjs');
  const part = {
    initSegmentReference: {},
    startTime: 12,
    endTime: 13,
    startByte: 40,
    endByte: 99,
    discontinuitySequence: 2,
    getUris: () => ['https://example.invalid/12.m4s?v=1'],
    getStatus: () => 0,
    isPreload: () => false,
    isPartial: () => false,
    hasPartialSegments: () => false,
  };
  const operation = {};
  const other = { ...part, startTime: 13, endTime: 14 };
  const pending = new Map([
    [other, {}],
    [part, operation],
  ]);
  for (const changed of [
    { initSegmentReference: null },
    { initSegmentReference: {} },
    { startTime: 12.1 },
    { endTime: 13.1 },
    { startByte: 41 },
    { endByte: 98 },
    { discontinuitySequence: 3 },
    { getStatus: () => 1 },
    { aesKey: {} },
    { isPreload: () => true },
    { isPartial: () => true },
    { hasPartialSegments: () => true },
    { getUris: () => [] },
    { getUris: () => [...part.getUris(), 'https://backup.invalid/12.m4s'] },
    { getUris: () => ['https://example.invalid/12.m4s?v=2'] },
  ]) {
    const different = { ...part, ...changed };
    matchPrefetch(pending, different);
    assert.equal(pending.has(different), false);
    const reverse = new Map([[different, operation]]);
    matchPrefetch(reverse, part);
    assert.equal(reverse.has(part), false);
  }
  const fresh = { ...part, getUris: () => [...part.getUris()] };
  const independent = new Map([[part, {}]]);
  matchPrefetch(pending, fresh);
  assert.equal(pending.size, 2);
  assert.equal(pending.get(fresh), operation);
  assert.equal(pending.has(part), false);
  assert.ok(pending.has(other));
  assert.ok(independent.has(part));
  const newer = {};
  pending.set(part, newer);
  matchPrefetch(pending, part);
  assert.equal(pending.get(part), newer);
  assert.equal(pending.get(fresh), operation);
  assert.throws(() => adaptPrefetch('changed segment prefetch'), /Unexpected Shaka/);
});
test('only a canceled foreground load wakes the Shaka player waiting on a preload', async () => {
  const { adaptPreload, settleCancellation } = require('./vega-shaka.cjs');
  const reason = Error('Canceled');
  for (const [preload, attached] of [
    [true, false],
    [false, false],
    [true, true],
  ]) {
    const spare = Promise.withResolvers();
    settleCancellation(preload, attached, spare, reason);
    spare.resolve('unaffected');
    assert.equal(await spare.promise, 'unaffected');
  }
  const active = Promise.withResolvers();
  const lock = Promise.race([new Promise(() => {}), active.promise]);
  settleCancellation(false, true, active, reason);
  active.resolve('unexpected success');
  await assert.rejects(lock, (e) => e === reason);
  assert.throws(() => adaptPreload('changed preload manager'), /Unexpected Shaka/);
});
test('Shaka releases only pending operations on a detached source during destruction', () => {
  const { adapt, cancelOnClose } = require('./vega-shaka.cjs');
  const calls = [];
  const entry = (id) => ({ p: { reject: (error) => calls.push([id, error]) } });
  const queues = new Map([
    ['video', [entry('v')]],
    ['audio', [entry('a')]],
    ['text', []],
  ]);
  const failure = () => 'closed';
  const source = { readyState: 'open' };
  let close;
  const events = {
    listenOnce(object, type, listener) {
      assert.equal(object, source);
      assert.equal(type, 'sourceclose');
      close = listener;
    },
  };
  cancelOnClose(source, queues, events, failure);
  assert.deepEqual(calls, []);
  queues.set('audio', []);
  close();
  assert.deepEqual(calls, [['v', 'closed']]);
  assert.equal(queues.get('video').length, 0);
  queues.set('audio', [entry('new')]);
  cancelOnClose(null, queues, events, failure);
  assert.deepEqual(calls, [['v', 'closed']]);
  cancelOnClose({ readyState: 'closed' }, queues, events, failure);
  assert.deepEqual(calls, [
    ['v', 'closed'],
    ['new', 'closed'],
  ]);
  assert.throws(() => adapt('    await Promise.all(cleanup);'), /Unexpected Shaka/);
});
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
function chatFrame(body, version = 0, op = 5) {
  const packet = Buffer.alloc(body.length + 16);
  packet.writeUInt32BE(packet.length, 0);
  packet.writeUInt16BE(16, 4);
  packet.writeUInt16BE(version, 6);
  packet.writeUInt32BE(op, 8);
  packet.writeUInt32BE(1, 12);
  body.copy(packet, 16);
  return packet;
}

function chatMessage(text) {
  return chatFrame(
    Buffer.from(JSON.stringify({ cmd: 'DANMU_MSG', info: [null, text, [0, 'guest']] })),
  );
}

async function chatFixture(t) {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
  t.mock.method(api, 'data', async () => ({ room_id: 7 }));
  t.mock.method(api, 'signed', async () => ({
    host_list: [{ host: 'chat.bilibili.com', wss_port: 443 }],
    token: 'fixture',
  }));
  let chat;
  const tree = await mount(() => {
    chat = useLiveChat(7, true);
    return null;
  });
  t.after(() => unmount(tree));
  const receive = (data) =>
    act(async () => sockets.at(-1).onmessage({ data: Uint8Array.from(data).buffer }));
  return {
    chat: () => chat,
    receive,
    authorize: () => receive(chatFrame(Buffer.from('{"code":0}'), 1, 8)),
    advance: (ms) => act(async () => t.mock.timers.tick(ms)),
  };
}

test('isolated incomplete chat packets do not exhaust a healthy room connection', async (t) => {
  const { deflateSync } = require('node:zlib');
  const { authorize, receive, advance, chat } = await chatFixture(t);
  const socket = sockets.at(-1);
  await authorize();
  const short = chatMessage('truncated').subarray(0, -1);
  for (let n = 0; n < 6; n++) {
    await receive(n % 2 ? chatFrame(deflateSync(short), 2) : short);
    assert.equal(socket.readyState, 1);
    await receive(chatMessage('next ' + n));
    await advance(400);
    assert.equal(chat().messages.length, n + 1);
    assert.equal(chat().messages.at(-1).text, 'next ' + n);
  }
  assert.equal(sockets.at(-1), socket);
  assert.equal(chat().state, '聊天已连接');
});

test('repeated incomplete packets reconnect and malformed handshakes stay bounded', async (t) => {
  const { authorize, receive, advance, chat } = await chatFixture(t);
  const count = sockets.length;
  await authorize();
  const short = chatMessage('truncated').subarray(0, -1);
  await receive(short);
  await receive(short);
  assert.equal(sockets.at(-1).readyState, 1);
  await receive(short);
  assert.equal(sockets.at(-1).readyState, 3);
  for (const delay of [2000, 4000, 6000]) {
    await advance(delay);
    assert.equal(sockets.at(-1).readyState, 1);
    await receive(short);
    assert.equal(sockets.at(-1).readyState, 3);
  }
  await advance(60000);
  assert.equal(sockets.length, count + 3);
  assert.match(chat().state, /不完整/);
});

test('chat treats a short packet header as incomplete and never keeps it for the next message', async (t) => {
  const { authorize, receive, advance, chat } = await chatFixture(t);
  const socket = sockets.at(-1);
  await authorize();
  const tail = chatMessage('incomplete').subarray(0, 10);
  await receive(tail);
  await receive(chatMessage('complete'));
  await advance(400);
  assert.deepEqual(
    chat().messages.map((row) => row.text),
    ['complete'],
  );
  await receive(tail);
  await receive(tail);
  assert.equal(socket.readyState, 1);
  await receive(tail);
  assert.equal(socket.readyState, 3);
});

test('chat size and nesting limits close an authorized socket without waiting for more events', async (t) => {
  const { deflateSync } = require('node:zlib');
  const { authorize, receive, advance, chat } = await chatFixture(t);
  await authorize();
  await receive(Buffer.alloc(1024 * 1024 + 1));
  assert.equal(sockets.at(-1).readyState, 3);
  assert.match(chat().state, /过大/);
  await advance(2000);
  await authorize();
  const nested = chatFrame(deflateSync(chatMessage('inner')), 2);
  await receive(chatFrame(deflateSync(nested), 2));
  assert.equal(sockets.at(-1).readyState, 3);
  assert.match(chat().state, /过大/);
  assert.equal(chat().messages.length, 0);
});

test('healthy traffic after a minute renews chat retries', async (t) => {
  const { authorize, advance, receive } = await chatFixture(t);
  for (let n = 0; n < 5; n++) {
    const socket = sockets.at(-1);
    await authorize();
    await advance(60000);
    await receive(chatMessage('healthy'));
    await act(async () => socket.onclose());
    await advance(2000);
    assert.notEqual(sockets.at(-1), socket);
  }
});

test('a chat handshake alone does not renew retries', async (t) => {
  const { authorize, advance } = await chatFixture(t);
  const count = sockets.length;
  for (const delay of [2000, 4000, 6000, 60000]) {
    await authorize();
    await act(async () => sockets.at(-1).onclose());
    await advance(delay);
  }
  assert.equal(sockets.length, count + 3);
  assert.equal(sockets.at(-1).readyState, 3);
});

test('denied chat authorization still closes the connection immediately', async (t) => {
  const { receive, chat } = await chatFixture(t);
  await receive(chatFrame(Buffer.from('{"code":1}'), 1, 8));
  assert.equal(sockets.at(-1).readyState, 3);
  assert.match(chat().state, /未授权/);
});

test('compressed chat reuses one inflate chunk and joins larger batches once', async (t) => {
  const { deflateSync } = require('node:zlib');
  const { chat, authorize } = await chatFixture(t);
  await authorize();
  const socket = sockets.at(-1);
  async function receive(raw) {
    const data = chatFrame(deflateSync(raw), 2).buffer;
    const from = t.mock.method(Buffer, 'from');
    const join = t.mock.method(Buffer, 'concat');
    try {
      socket.onmessage({ data });
    } finally {
      from.mock.restore();
      join.mock.restore();
    }
    const copies = from.mock.calls.filter(({ arguments: [b] }) => b instanceof Uint8Array);
    assert.equal(copies.length, 0);
    assert.equal(join.mock.callCount(), raw.length > 16384 ? 1 : 0);
    await act(async () => t.mock.timers.tick(400));
  }
  await receive(chatMessage('小包'));
  assert.equal(chat().messages[0].text, '小包');
  // Put the first byte of a multibyte character at the end of an inflate chunk.
  const split = chatMessage('跨块');
  const padding = 16383 - split.indexOf('跨') - chatMessage('').length;
  await receive(Buffer.concat([chatMessage('a'.repeat(padding)), split]));
  assert.equal(chat().messages.at(-1).text, '跨块');
  for (const size of [20, 300, 2000]) {
    const rows = Array.from({ length: size }, (_, i) =>
      chatMessage('弹幕'.repeat(62) + String(i).padStart(4, '0')),
    );
    await receive(Buffer.concat(rows));
    assert.equal(chat().messages.at(-1).text.slice(-4), String(size - 1).padStart(4, '0'));
    assert.equal(chat().messages.at(-1).user, 'guest');
  }
  assert.equal(chat().messages.length, 30);
  assert.equal(chat().messages[0].text.slice(-4), '0285');
  assert.equal(chat().messages[15].text.slice(-4), '1985');
  const large = chatFrame(deflateSync(Buffer.alloc(1024 * 1024 + 1)), 2);
  await act(async () => socket.onmessage({ data: large.buffer }));
  assert.equal(socket.readyState, 3);
  assert.match(chat().state, /过大/);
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

test('loopback media scenarios isolate retries and keep HEAD side effect free', () => {
  const { createPlan } = require('./simulator-media.cjs');
  const plan = createPlan();
  const run = (path, now = 0, method = 'GET') => plan(path, method, now);
  assert.deepEqual(run('/tv.m3u8'), { file: 'tv.m3u8', delay: 0 });
  assert.equal(run('/once1/chunk4.m4s', 0, 'HEAD').file, 'chunk4.m4s');
  assert.equal(run('/once1/chunk4.m4s').status, 503);
  assert.equal(run('/once1/chunk4.m4s').delay, 0);
  assert.equal(run('/once2/chunk4.m4s').status, 503);
  assert.equal(run('/hold1/chunk4.m4s', 8000).delay, 0);
  assert.equal(run('/hold1/chunk5.m4s', 9000).delay, 16000);
  assert.equal(run('/hold1/chunk5.m4s', 22000).delay, 3000);
  assert.equal(run('/hold1/chunk5.m4s', 30000).delay, 0);
  for (const time of [100, 12100, 32100]) {
    assert.equal(run('/slow1/chunk5.m4s', time).delay, 16000);
    assert.equal(run('/late1/chunk5.m4s', time).delay, 24000);
  }
  assert.equal(run('/late1/chunk5.m4s', 0, 'HEAD').delay, 0);
  for (const path of ['/unknown', '/../flash.mp4', '/once0/%2e%2e/a', '/chunk28.m4s']) {
    assert.equal(run(path).status, 404);
  }
  assert.equal(run('/tv.m3u8', 0, 'POST').status, 405);
});

test('paced 4K ranges pause once at 48 percent and isolate repeated trials', () => {
  const { createPlan } = require('./simulator-media.cjs');
  const plan = createPlan();
  const get = (group) => plan('/p' + group + '/large.mp4', 'GET', 0);
  assert.equal(plan('/p81/large.mp4', 'HEAD', 0).delay, 0);
  assert.equal(get('01').rangeDelay(0, 262143, 1000000), 84);
  assert.equal(get('81').rangeDelay(479999, 504998, 1000000), 8);
  assert.equal(get('81').rangeDelay(480000, 504999, 1000000), 8008);
  assert.equal(get('81').rangeDelay(480000, 504999, 1000000), 8);
  assert.equal(get('82').rangeDelay(700000, 724999, 1000000), 8008);
  assert.equal(get('31').rangeDelay(600000, 624999, 1000000), 3008);
  assert.equal(get('91').status, 404);
  assert.equal(plan('/p31/flash.mp4', 'GET', 0).status, 404);
});

test('the audio timing clip has its own URL and never consumes a segment fault', () => {
  const { createPlan } = require('./simulator-media.cjs');
  const { commands } = require('./simulator-cast.cjs');
  const plan = createPlan();
  for (const method of ['HEAD', 'GET']) {
    assert.deepEqual(plan('/timing.mp4', method, 0), { file: 'timing.mp4', delay: 0 });
  }
  assert.deepEqual(commands(['play', '/timing.mp4', 'pause']), [
    ['SetAVTransportURI', '/timing.mp4'],
    ['Play'],
    ['Pause'],
  ]);
  assert.throws(() => commands(['play', '/once1/timing.mp4']));
  assert.equal(plan('/once1/chunk4.m4s', 'GET', 0).status, 503);
});

test('fixture reads only the requested byte range and rejects malformed offsets', () => {
  const { byteRange } = require('./simulator-media.cjs');
  assert.deepEqual(byteRange(undefined, 25), { status: 200, start: 0, end: 24 });
  assert.deepEqual(byteRange('bytes=4-6', 25), { status: 206, start: 4, end: 6 });
  assert.deepEqual(byteRange('bytes=3-', 25), { status: 206, start: 3, end: 24 });
  assert.deepEqual(byteRange('bytes=4-100', 25), { status: 206, start: 4, end: 24 });
  for (const header of ['bytes=30-', 'bytes=7-5', 'bytes=1-3,4-5', 'bytes=-1', 'other=1-2']) {
    assert.equal(byteRange(header, 25).status, 416);
  }
});

test('the simulator sender validates a whole sequence before dispatch and emits only status fields', async () => {
  const { commands, report, run } = require('./simulator-cast.cjs');
  const calls = [];
  const stub = (action, arg) => {
    calls.push([action, arg]);
    return '<CurrentTransportState>PLAYING</CurrentTransportState><TrackDuration>0:00:56</TrackDuration><RelTime>0:00:09</RelTime><TrackURI>private</TrackURI>';
  };
  const reports = [];
  await run(commands('play /once4/tv.m3u8 pause resume seek 6 status stop'.split(' ')), stub, (r) =>
    reports.push(r),
  );
  assert.deepEqual(
    calls.map((c) => c[0]),
    [
      'SetAVTransportURI',
      'Play',
      'Pause',
      'Play',
      'Seek',
      'GetTransportInfo',
      'GetPositionInfo',
      'Stop',
    ],
  );
  assert.equal(calls[0][1], '/once4/tv.m3u8');
  assert.deepEqual(reports, [{ state: 'PLAYING', position: '0:00:09', duration: '0:00:56' }]);
  assert.throws(() => report('invalid', '<RelTime>private</RelTime>'));
  for (const input of [
    'play /flash.mp4 seek 56',
    'play http://example.invalid',
    'play /../small.mp4',
    'play /chunk5.m4s',
    'play /flash.mp4;stop',
    'wait -1',
    'wait 1000',
    'seek',
    'unknown',
  ])
    assert.throws(() => commands(input.split(' ')));
});

test('the MP4 seek check validates the final target, refuses active media and stops on failure', async () => {
  const { checkSeeks } = require('./simulator-cast.cjs');
  let playing = false;
  let position = 0;
  let elapsed = 0;
  let started = 0;
  let frozenDelta;
  let stale = false;
  const sources = [];
  const seeks = [];
  const reports = [];
  const send = (action, value) => {
    if (action === 'SetAVTransportURI') sources.push(value);
    if (action === 'Play') playing = true;
    if (action === 'Stop') playing = false;
    if (action === 'Seek') {
      seeks.push(value);
      position = value;
      started = elapsed;
    }
    if (action === 'GetTransportInfo')
      return (
        '<CurrentTransportState>' +
        (playing ? 'PLAYING' : 'NO_MEDIA_PRESENT') +
        '</CurrentTransportState>'
      );
    if (action === 'GetPositionInfo') {
      const seconds = Math.floor(position + (frozenDelta ?? (elapsed - started) / 1000));
      return (
        '<RelTime>0:00:' +
        (playing ? String(seconds).padStart(2, '0') : '00') +
        '</RelTime><TrackDuration>0:00:' +
        (playing || stale ? '56' : '00') +
        '</TrackDuration>'
      );
    }
  };
  const check = (n, file) =>
    checkSeeks(n, send, (r) => reports.push(r), {
      file,
      wait: async (ms) => {
        elapsed += ms;
      },
      now: () => elapsed,
    });

  for (const n of [0, -1, 1.5, 11, NaN]) await assert.rejects(check(n));
  for (const file of ['/tv.m3u8', '/other.mp4', '/small.mp4?extra', '/p11/large.mp4'])
    await assert.rejects(check(1, file), /fixture/);
  assert.deepEqual(sources, []);
  playing = true;
  await assert.rejects(check(1), /idle/);
  assert.ok(playing);
  playing = false;
  await check(2);
  assert.deepEqual(sources, ['/large.mp4']);
  const cycle = [38, 4, 45, 22, 6, 39, 12, 46, 8, 28, 6];
  assert.deepEqual(seeks, [...cycle, ...cycle]);
  assert.equal(playing, false);
  assert.equal(reports.length, 14);
  assert.deepEqual(reports[2], { group: 3, target: 6, first: 9, last: 11, advanced: true });
  assert.equal(elapsed, 5000 + 14 * 7000 + 5000);
  seeks.length = 0;
  reports.length = 0;
  await check('gaps');
  assert.equal(seeks.length, 25);
  assert.deepEqual(seeks.slice(0, 5), [26.5, 22.5, 35.5, 32, 12.5]);
  assert.deepEqual(seeks.slice(-4), seeks.slice(0, 4));
  assert.equal(reports[3].last, 37);
  assert.equal(reports[3].advanced, true);
  seeks.length = 0;
  await check('varied');
  assert.equal(seeks.length, 140);
  assert.deepEqual(seeks.slice(0, 6), [1.25, 23.75, 22.75, 22, 36.5, 34]);
  assert.deepEqual(seeks.slice(-3), [37, 39.25, 1]);
  const expected = [...seeks];
  for (const file of ['/small.mp4', '/flash.mp4']) {
    seeks.length = 0;
    await check('varied', file);
    assert.equal(sources.at(-1), file);
    assert.deepEqual(seeks, expected);
  }
  await assert.rejects(check('other'));
  for (frozenDelta of [0, 1]) {
    await assert.rejects(check(1), /progress/);
    assert.equal(reports.at(-1).advanced, false);
    assert.equal(playing, false);
  }
  frozenDelta = undefined;
  stale = true;
  await assert.rejects(check(1), /Stale/);
  assert.equal(playing, false);
});
