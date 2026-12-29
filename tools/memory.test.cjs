const test = require('node:test');
const assert = require('node:assert/strict');
const { stats, compare, summarize } = require('./compare-memory.cjs');
function sample() {
  const env = {
    platform: 'offline',
    arch: 'armv7',
    system: 'mock',
    build: 'Release',
    scene: 'live',
    network: 'fixture',
    sample: 'demo',
    quality: '1080p',
    fps: 60,
    comments: 'on',
    visibility: 'foreground',
    patch: 'none',
  };
  return {
    version: 1,
    revision: 'synthetic',
    env,
    roles: ['ui', 'media'],
    unit: 'KiB',
    samples: Array.from({ length: 38 }, (_, i) => ({
      ms: 5000 * i,
      visibility: env.visibility,
      quality: env.quality,
      fps: 60,
      phase: i === 0 ? 'warm' : i === 37 ? 'exit' : 'play',
      processes: [
        { role: 'ui', pss: i, rss: 500, drm: 0, swapPss: 1 },
        { role: 'media', pss: 3, rss: 40, drm: 2, swapPss: 0 },
      ],
    })),
  };
}
test('memory statistics preserve zero and exclude missing values', () => {
  assert.deepEqual(stats([0, 2, null, 4, 6]), { n: 4, median: 3, p95: 6, max: 6 });
  assert.equal(stats([4, 1, 3]).median, 3);
  assert.equal(stats([null]).p95, null);
  const a = sample(),
    b = sample();
  b.samples[1].processes.pop();
  b.samples[37].processes[0].pss = 0;
  b.samples[0].processes[0].pss = 10;
  const r = compare(a, b);
  assert.equal(r.before.metrics.total.residual, 37);
  assert.equal(r.after.metrics.total.residual, -10);
  assert.equal(r.after.metrics.total.n, 35);
  assert.equal(r.before.metrics.rss.median, 540);
  assert.equal(r.before.metrics.total.growing, true);
  assert.equal(r.before.metrics.uss.n, 0);
  b.env.fps = 30;
  assert.throws(() => compare(a, b));
});
test('units, visibility and malformed memory records', () => {
  const a = sample();
  a.unit = 'bytes';
  assert.equal(summarize(a).metrics.rss.median, 540 / 1024);
  a.env.visibility = 'background';
  a.samples.forEach((s) => (s.visibility = 'background'));
  assert.equal(summarize(a).metrics.total.n, 0);
  a.samples[1].ms = 0;
  assert.throws(() => summarize(a));
});
