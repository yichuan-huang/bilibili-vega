// Run on the host with a local observer that returns one JSON array of
// anonymous process measurements on stdout. Keep raw vendor output local.
const fs = require('node:fs');
const { execFileSync } = require('node:child_process');
const { performance } = require('node:perf_hooks');
const { summarize } = require('./compare-memory.cjs');
const [config, output] = process.argv.slice(2);
if (!config || !output || !fs.existsSync('.measure-memory'))
  throw Error('Set .measure-memory and supply local config and output paths');
const { env, roles, revision, phase, count, observer, unit } = JSON.parse(
  fs.readFileSync(config, 'utf8'),
);
if (!Number.isInteger(count) || count < 1 || count > 7200 || typeof observer !== 'string')
  throw Error('Invalid sampling configuration');
const result = { version: 1, env, roles, revision, unit, samples: [], events: [] };
const start = performance.now();
function take() {
  const ms = Math.round(performance.now() - start);
  const {
    processes,
    playback,
    system,
    visibility,
    quality,
    fps,
    events = [],
  } = JSON.parse(execFileSync(observer, [], { encoding: 'utf8', timeout: 4000 }));
  result.samples.push({ ms, phase, visibility, quality, fps, playback, processes, system });
  result.events.push(...events);
  summarize(result);
  fs.writeFileSync(output, JSON.stringify(result), { mode: 0o600 });
  if (result.samples.length < count)
    setTimeout(take, Math.max(0, start + result.samples.length * 5000 - performance.now()));
}
take();
