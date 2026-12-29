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
