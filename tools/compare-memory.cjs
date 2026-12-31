const fs = require('node:fs');
const fields = ['pss', 'rss', 'swapPss', 'drm', 'uss', 'hermes', 'native', 'total'];
const labels = [
  'platform',
  'arch',
  'system',
  'build',
  'scene',
  'network',
  'sample',
  'quality',
  'fps',
  'comments',
  'visibility',
  'patch',
];
function check(flag, message) {
  if (!flag) throw Error(message);
}

// One pair of secondary heap snapshots, in whole KiB. The
// caller excludes the main heap, direct allocations and unrelated mappings.
function estimateSecondaryHeaps({ unit, arenas, mappings }) {
  check(
    unit === 'KiB' &&
      Array.isArray(arenas) &&
      arenas.length &&
      Array.isArray(mappings) &&
      arenas.length === mappings.length,
    'Expected paired secondary heap samples in KiB',
  );
  const size = (n) => Number.isSafeInteger(n) && n >= 0;
  const groups = new Map();
  let capacity = 0,
    inUse = 0,
    free = 0,
    pss = 0;
  for (const { extent, current, free: unused } of arenas) {
    check(
      size(extent) &&
        extent > 0 &&
        size(current) &&
        size(unused) &&
        unused <= current &&
        current <= extent,
      'Invalid heap sizes',
    );
    capacity += extent;
    check(size(capacity), 'Unsafe heap total');
    inUse += current - unused;
    free += unused;
    // Equal extents can be indistinguishable. Pool them before estimating.
    const group = groups.get(extent) ?? { unmatched: 0, outsideFree: 0, resident: 0 };
    group.unmatched++;
    group.outsideFree += extent - unused;
    groups.set(extent, group);
  }
  for (const { extent, pss: resident, privateDirty } of mappings) {
    const group = groups.get(extent);
    check(group?.unmatched > 0, 'Unmatched heap extent');
    check(
      size(resident) && resident <= extent && resident === privateDirty,
      'Expected private dirty heap pages',
    );
    group.unmatched--;
    group.resident += resident;
    pss += resident;
  }
  // Even if all space outside the free blocks is resident, any excess
  // must overlap the free blocks. This does not measure reclaimable pages.
  let minimumFreePss = 0;
  for (const { resident, outsideFree } of groups.values())
    minimumFreePss += Math.max(0, resident - outsideFree);
  return { unit, heaps: arenas.length, pss, inUse, free, minimumFreePss };
}

function stats(values) {
  const a = values.filter(Number.isFinite).sort((x, y) => x - y);
  const n = a.length;
  if (!n) return { n, median: null, p95: null, max: null };
  return {
    n,
    median: (a[Math.floor(n / 2)] + a[Math.floor((n - 1) / 2)]) / 2,
    p95: a[Math.ceil(n * 0.95) - 1],
    max: a[n - 1],
  };
}
function summarize(run) {
  check(
    run.version === 1 && Array.isArray(run.samples) && run.samples.length,
    'Expected v1 samples',
  );
  check(run.env && labels.every((k) => run.env[k] != null), 'Missing environment labels');
  check(['KiB', 'bytes', 'MiB'].includes(run.unit), 'Invalid memory unit');
  const factor = { KiB: 1, bytes: 1 / 1024, MiB: 1024 }[run.unit];
  const roles = run.roles;
  check(
    Array.isArray(roles) &&
      roles.length &&
      roles.every((x) => typeof x === 'string') &&
      new Set(roles).size === roles.length,
    'Missing or duplicate roles',
  );
  let previous = -1,
    gaps = 0;
  const rows = run.samples.map((s) => {
    check(Number.isFinite(s.ms) && s.ms > previous && s.ms >= 0, 'Invalid sample time');
    if (previous >= 0) gaps += Math.max(0, Math.round((s.ms - previous) / 5000) - 1);
    previous = s.ms;
    check(
      s.visibility === run.env.visibility && s.quality === run.env.quality && s.fps === run.env.fps,
      'Mixed playback conditions',
    );
    check(
      ['warm', 'play', 'exit'].includes(s.phase) && Array.isArray(s.processes),
      'Invalid phase or process list',
    );
    const names = new Set(s.processes.map((p) => p.role));
    check(
      names.size === s.processes.length && [...names].every((x) => roles.includes(x)),
      'Duplicate or unexpected role',
    );
    const row = { ms: s.ms, phase: s.phase };
    for (const k of fields.slice(0, -1)) {
      const values = s.processes.map((p) => p[k]);
      check(
        values.every((v) => v == null || (Number.isFinite(v) && v >= 0)),
        'Invalid ' + k,
      );
      row[k] =
        names.size === roles.length && values.every(Number.isFinite)
          ? values.reduce((a, b) => a + b, 0) * factor
          : null;
    }
    row.total =
      run.env.visibility === 'foreground' && [row.pss, row.swapPss, row.drm].every(Number.isFinite)
        ? row.pss + row.swapPss + row.drm
        : null;
    return row;
  });
  const phase = (name) => rows.filter((x) => x.phase === name);
  const tail = (name) => {
    const a = phase(name);
    return a.filter((x) => x.ms > a.at(-1).ms - 60000);
  };
  const report = {
    revision: run.revision,
    unit: 'KiB',
    samples: rows.length,
    expected: Math.round((rows.at(-1).ms - rows[0].ms) / 5000) + 1,
    gaps,
    metrics: {},
  };
  for (const k of fields) {
    const data = phase('play').map((x) => x[k]);
    const warm = stats(tail('warm').map((x) => x[k])),
      exit = stats(tail('exit').map((x) => x[k]));
    const windows = [];
    for (let i = 0; i + 12 <= data.length; i += 12)
      windows.push(stats(data.slice(i, i + 12)).median);
    const growing =
      windows.length >= 3 && windows.every((v, i) => v != null && (!i || v > windows[i - 1]));
    report.metrics[k] = {
      ...stats(data),
      warm,
      exit,
      residual: warm.median == null || exit.median == null ? null : exit.median - warm.median,
      windows,
      growing,
    };
  }
  const events = run.events || [];
  report.events = {};
  for (const name of [
    'firstFrameMs',
    'inputMs',
    'rebufferMs',
    'droppedFrames',
    'fps',
    'cpuPercent',
  ]) {
    const values = events.map((x) => x[name]).filter((v) => v != null);
    check(
      values.every((v) => Number.isFinite(v) && v >= 0),
      'Invalid event data',
    );
    report.events[name] = stats(values);
    if (name === 'rebufferMs')
      report.events[name].sum = values.length ? values.reduce((a, b) => a + b, 0) : null;
  }
  return report;
}
function compare(a, b) {
  const before = summarize(a),
    after = summarize(b);
  for (const k of labels) check(a.env[k] === b.env[k], 'Different ' + k);
  check(
    a.roles.slice().sort().join('|') === b.roles.slice().sort().join('|'),
    'Different processes',
  );
  const delta = {};
  for (const k of fields) {
    const x = before.metrics[k],
      y = after.metrics[k];
    delta[k] = Object.fromEntries(
      ['median', 'p95', 'max', 'residual'].map((n) => [
        n,
        x[n] == null || y[n] == null ? null : y[n] - x[n],
      ]),
    );
  }
  return { environment: a.env, before, after, delta };
}
if (require.main === module) {
  try {
    check(
      process.argv.length === 4,
      'Usage: node tools/compare-memory.cjs baseline.json candidate.json',
    );
    const read = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
    console.log(JSON.stringify(compare(read(process.argv[2]), read(process.argv[3])), null, 2));
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
module.exports = { stats, summarize, compare, estimateSecondaryHeaps };
