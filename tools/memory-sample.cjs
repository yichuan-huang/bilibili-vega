// The host observer returns one JSON object with anonymous process readings.
// Keep the same monotonic clock through warm-up, playback and exit.
const fs = require('node:fs');
const { execFileSync } = require('node:child_process');
const { performance } = require('node:perf_hooks');
const { summarize } = require('./compare-memory.cjs');
function samplePhases(config) {
  const order = ['warm', 'play', 'exit'];
  const plan = config.phases === undefined ? [config] : config.phases;
  if (
    !Array.isArray(plan) ||
    !plan.length ||
    (config.phases !== undefined && (config.phase !== undefined || config.count !== undefined))
  )
    throw Error('Invalid sampling plan');
  let previous = -1;
  const phases = [];
  for (const part of plan) {
    const index = order.indexOf(part?.phase);
    if (
      index <= previous ||
      !Number.isInteger(part.count) ||
      part.count < 1 ||
      phases.length + part.count > 7200
    )
      throw Error('Invalid sampling phase or count');
    previous = index;
    phases.push(...Array(part.count).fill(part.phase));
  }
  return phases;
}

function main() {
  const [config, output] = process.argv.slice(2);
  if (!config || !output || !fs.existsSync('.measure-memory'))
    throw Error('Set .measure-memory and supply local config and output paths');
  const settings = JSON.parse(fs.readFileSync(config, 'utf8'));
  const { env, roles, revision, observer, unit } = settings;
  const phases = samplePhases(settings);
  if (typeof observer !== 'string' || !observer) throw Error('Missing sampling observer');
  const result = { version: 1, env, roles, revision, unit, samples: [], events: [] };
  const start = performance.now();
  function take() {
    const phase = phases[result.samples.length];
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
    if (result.samples.length < phases.length)
      setTimeout(take, Math.max(0, start + result.samples.length * 5000 - performance.now()));
  }
  take();
}
if (require.main === module) main();

module.exports = { samplePhases };
