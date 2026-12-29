// Synthetic workload. This measures callbacks on the host, not TV memory.
const { act, mount, unmount } = require('./tv.cjs');
const { defaults } = require('../presentation');
const Overlay = require('../Overlay').default;
async function run() {
  let callbacks = 0,
    now = 0;
  const tasks = new Map();
  global.setTimeout = (fn, ms) => {
    const id = {};
    tasks.set(id, { fn, due: now + ms });
    return id;
  };
  global.clearTimeout = (id) => tasks.delete(id);
  const lines = [
    { id: 1, time: 1, text: 'A', mode: 1 },
    { id: 2, time: 15, text: 'B', mode: 1 },
  ];
  const tree = await mount(Overlay, {
    s: 1,
    prefs: { ...defaults, danmaku: true },
    mask: null,
    live: null,
    readTime: () => now / 1000,
    extra: { lines },
    total: 40,
    preview: null,
    menu: '',
  });
  await act(async () =>
    tree.root
      .findAllByType('View')[0]
      .props.onLayout({ nativeEvent: { layout: { width: 1920, height: 1080 } } }),
  );
  while (tasks.size) {
    const [key, task] = tasks.entries().next().value;
    if (task.due > 40000) break;
    tasks.delete(key);
    now = task.due;
    callbacks++;
    await act(async () => task.fn());
  }
  await unmount(tree);
  if (tasks.size) throw Error('Unreleased timer');
  console.log(JSON.stringify({ durationMs: 40000, callbacks, remaining: tasks.size }));
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
