#!/usr/bin/env node
// Read-only host adapter for tools/memory-sample.cjs. Emit no raw service or device data.
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');

function observe(output) {
  const blocks = output
    .split(/(?=InstId:\s*\d+,)/)
    .filter((v) => /\bid:\s*com\.yichuanhuang\.bilibilivega\.main,/.test(v));
  if (blocks.length !== 1) throw Error('Expected one main application container');
  const block = blocks[0];
  const value = (re, source = block) => {
    const m = re.exec(source);
    return m ? Number(m[1]) : null;
  };
  const visibility = block.match(/\bstate:\s*(FOREGROUND|BACKGROUND)\b/)?.[1].toLowerCase();
  const pss = value(/^\s*pss:\s*(\d+)kb/im);
  if (!visibility || !pss) throw Error('Missing application memory or visibility');
  const session = block.match(/^\s*App Session:[^\n]*/m)?.[0] ?? '';
  const playback = ['audio-playback', 'video-playback', 'media-playback'].filter((k) =>
    session.includes(k),
  ).length;
  const process = {
    role: 'main',
    pss,
    uss: value(/\buss:\s*(\d+)kb/i),
    rss: value(/rss mem:\s*(\d+)kb/i) || null,
    swapPss: value(/swap pss:\s*(\d+)kb/i),
    drm: value(/\bdrm:\s*(\d+)kb/i),
  };
  // Guest-wide observations help diagnose pressure outside the app's container.
  // The kernel pressure total is cumulative time, not a memory size.
  const system = {
    availableKiB: value(/^MemAvailable:\s*(\d+)\s+kB/m, output),
    anonymousKiB: value(/^AnonPages:\s*(\d+)\s+kB/m, output),
    sharedKiB: value(/^Shmem:\s*(\d+)\s+kB/m, output),
    fullPressureUs: value(/^full\s+.*\btotal=(\d+)/m, output),
  };
  return { visibility, playback, quality: 'unknown', fps: 'unknown', processes: [process], system };
}
if (require.main === module) {
  try {
    if (!fs.existsSync('.measure-memory')) throw Error('Memory measurement is disabled');
    const { VEGA_CLI = 'vega', VEGA_EMULATOR, VDA = 'vda' } = process.env;
    if (VEGA_EMULATOR && !/^emulator-\d+$/.test(VEGA_EMULATOR)) throw Error('Simulator required');
    const command =
      'vlcm dump-state rm && { grep -E "^(MemAvailable|AnonPages|Shmem):" /proc/meminfo 2>/dev/null || true; ' +
      'grep "^full " /proc/pressure/memory 2>/dev/null || true; }';
    const result = execFileSync(
      VEGA_EMULATOR ? VDA : VEGA_CLI,
      VEGA_EMULATOR
        ? ['-s', VEGA_EMULATOR, 'shell', command]
        : ['device', 'run-cmd', '-d', 'Simulator', '-c', command],
      { encoding: 'utf8', timeout: 3500, stdio: ['ignore', 'pipe', 'pipe'] },
    );
    console.log(JSON.stringify(observe(result)));
  } catch {
    console.error(
      'No simulator sample. Check .measure-memory, the simulator and the active application.',
    );
    process.exitCode = 1;
  }
}
module.exports = { observe };
