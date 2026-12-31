const test = require('node:test');
const assert = require('node:assert/strict');
const { stats, compare, summarize, estimateSecondaryHeaps } = require('./compare-memory.cjs');

test('equal secondary extents do not imply a particular arena to mapping assignment', () => {
  const arenas = [
    { extent: 1024, current: 1024, free: 768 },
    { extent: 1024, current: 1024, free: 256 },
    { extent: 2048, current: 1792, free: 1792 },
  ];
  const mappings = [
    { extent: 1024, pss: 256, privateDirty: 256 },
    { extent: 1024, pss: 896, privateDirty: 896 },
    { extent: 2048, pss: 1920, privateDirty: 1920 },
  ];
  for (const order of [mappings, [mappings[1], mappings[2], mappings[0]]]) {
    assert.deepEqual(estimateSecondaryHeaps({ unit: 'KiB', arenas, mappings: order }), {
      unit: 'KiB',
      heaps: 3,
      pss: 3072,
      inUse: 1024,
      free: 2816,
      // 128 KiB across the identical extents, plus 1664 in the larger one.
      minimumFreePss: 1792,
    });
  }
});

test('nonresident space in another heap cannot offset resident free pages', () => {
  const sample = {
    unit: 'KiB',
    arenas: [
      { extent: 512, current: 512, free: 128 },
      { extent: 1024, current: 1024, free: 0 },
    ],
    mappings: [
      { extent: 512, pss: 512, privateDirty: 512 },
      { extent: 1024, pss: 0, privateDirty: 0 },
    ],
  };
  assert.equal(estimateSecondaryHeaps(sample).minimumFreePss, 128);
});

test('exclude incomplete, shared, invalid or ambiguous secondary heap snapshots', () => {
  const arena = { extent: 512, current: 384, free: 128 };
  const mapping = { extent: 512, pss: 256, privateDirty: 256 };
  const sample = { unit: 'KiB', arenas: [arena], mappings: [mapping] };
  assert.equal(estimateSecondaryHeaps(sample).minimumFreePss, 0);
  for (const invalid of [
    { unit: 'bytes' },
    { mappings: [], arenas: [] },
    { mappings: [mapping, mapping] },
    { arenas: [arena, arena] },
    { mappings: [{ ...mapping, extent: 768 }] },
    { mappings: [{ ...mapping, privateDirty: 252 }] },
    { mappings: [{ ...mapping, pss: 513, privateDirty: 513 }] },
    { arenas: [{ ...arena, free: -1 }] },
    { arenas: [{ ...arena, free: 129.5 }] },
    { arenas: [{ ...arena, free: 385 }] },
    { arenas: [{ ...arena, current: 513 }] },
    { arenas: [{ ...arena, current: null }] },
    { arenas: [arena, arena], mappings: [mapping, { ...mapping, extent: 1024 }] },
  ])
    assert.throws(() => estimateSecondaryHeaps({ ...sample, ...invalid }), /heap/);
});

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

test('simulator observation selects one main container and keeps raw identities out of samples', () => {
  const { observe } = require('./simulator-observer.cjs');
  const other = 'InstId: 86542, id: example.other.main, state: FOREGROUND, type: I\npss: 100kb';
  const line = 'InstId: 12345, id: com.yichuanhuang.bilibilivega.main, state: FOREGROUND, type: I';
  const raw = [
    other,
    line,
    'App Session: [sessions: ("video-playback", "audio-playback", "media-playback")]',
    'Memory Policy NORMAL, rss mem: 0kb',
    'pss: 120000kb, uss: 91000kb, swap pss: 0kb, ion: 0kb, drm: 3kb',
    'pcpu: 17',
    other,
  ].join('\n');
  const sample = observe(raw);
  assert.deepEqual(sample.processes, [
    { role: 'main', pss: 120000, uss: 91000, rss: null, swapPss: 0, drm: 3 },
  ]);
  assert.equal(sample.playback, 3);
  assert.equal(sample.visibility, 'foreground');
  assert.equal(sample.quality, 'unknown');
  assert.equal(sample.fps, 'unknown');
  assert.doesNotMatch(JSON.stringify(sample), /12345|86542|\.main/);
  assert.throws(() => observe(other), /one main/);
  assert.throws(() => observe(raw + '\n' + raw), /one main/);
  assert.throws(() => observe(line), /memory/);
});
test('a small host scheduling delay is not a missed five-second observation', () => {
  const config = sample();
  config.samples[1].ms += 7;
  assert.equal(summarize(config).gaps, 0);
  config.samples.splice(3, 2);
  assert.equal(summarize(config).gaps, 2);
});

test('guest memory headroom and pressure stay outside the application budget', () => {
  const { observe } = require('./simulator-observer.cjs');
  const lines = [
    'InstId: 7, id: com.yichuanhuang.bilibilivega.main, state: FOREGROUND, type: I',
    'pss: 120000kb, uss: 91000kb, swap pss: 0kb, ion: 0kb, drm: 3kb',
    'MemAvailable: 2010000 kB',
    'AnonPages:  684200 kB',
    'Shmem:  610200 kB',
    'full avg10=0.00 avg60=0.07 avg300=0.22 total=3123456',
  ];
  const observed = observe(lines.join('\n'));
  assert.deepEqual(observed.system, {
    availableKiB: 2010000,
    anonymousKiB: 684200,
    sharedKiB: 610200,
    fullPressureUs: 3123456,
  });
  assert.equal(observed.processes[0].pss, 120000);
  const limited = observe(lines.slice(0, 2).join('\n'));
  assert.equal(limited.system.availableKiB, null);
  assert.equal(limited.system.fullPressureUs, null);
});

test('only matching Vega incident headers contribute to public counts', () => {
  const { classify } = require('./simulator-incidents.cjs');
  const process = 'Process:com.yichuanhuang.bilibilivega';
  const other = 'Process:com.example.different\nCrashReason:AppNotResponding\n' + process;
  assert.equal(classify(other), null);
  assert.equal(classify(process + '.other\nCrashReason:AppNotResponding'), null);
  assert.equal(
    classify(process + '.main\nCrashReason:ReclaimMediaResource'),
    'ReclaimMediaResource',
  );
  assert.equal(classify(process + '\r\nCrashReason: AppNotResponding\r\n'), 'AppNotResponding');
  assert.equal(classify(process + '\nCrashReason:LowMemoryKiller'), 'LowMemoryKiller');
  assert.equal(classify(process + '\nCrashLang:Native\nCrashReason:SIGSEGV'), 'SIGSEGV');
  assert.equal(classify(process + '\nCrashLang:Native\nCrashReason:SIGABRT'), 'SIGABRT');
  assert.equal(classify(process + '\nCrashReason:SIGABRT untrusted text'), 'other');
  assert.equal(classify(process + '\nCrashReason:SIGSEGV untrusted text'), 'other');
  assert.equal(classify(process + '\nCrashReason:secret account information'), 'other');
  assert.equal(classify(process), 'other');
  assert.equal(classify('caused by ' + process), null);
});

test('a single host recording can include warm, playback and exit on the same clock', () => {
  const { samplePhases } = require('./memory-sample.cjs');
  const plan = samplePhases({
    phases: [
      { phase: 'warm', count: 1 },
      { phase: 'play', count: 36 },
      { phase: 'exit', count: 1 },
    ],
  });
  const run = sample();
  assert.deepEqual(
    plan,
    run.samples.map((s) => s.phase),
  );
  assert.deepEqual(samplePhases({ phase: 'play', count: 2 }), ['play', 'play']);
  assert.deepEqual(samplePhases({ phase: 'warm', count: 1 }), ['warm']);
  for (const invalid of [
    {},
    { phases: [] },
    { phase: 'warm', count: 1, phases: [{ phase: 'play', count: 1 }] },
    { phases: [{ phase: 'warm', count: 0 }] },
    { phases: [{ phase: 'play', count: 0.5 }] },
    { phases: [{ phase: 'other', count: 1 }] },
    {
      phases: [
        { phase: 'play', count: 7200 },
        { phase: 'exit', count: 1 },
      ],
    },
    {
      phases: [
        { phase: 'play', count: 1 },
        { phase: 'warm', count: 1 },
      ],
    },
    {
      phases: [
        { phase: 'warm', count: 2 },
        { phase: 'warm', count: 2 },
      ],
    },
  ])
    assert.throws(() => samplePhases(invalid), /sampling/);
});
