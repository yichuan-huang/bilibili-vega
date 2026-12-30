// Drive only this app in a foreground emulator using the synthetic loopback server.
const { execFileSync } = require('node:child_process');
const { setTimeout: delay } = require('node:timers/promises');
const { createPlan } = require('./simulator-media.cjs');

function commands(args) {
  if (!args.length) throw Error('Empty sequence');
  const steps = [];
  const plan = createPlan();
  for (let i = 0; i < args.length; i++) {
    const command = args[i];
    if (command === 'play') {
      const src = args[++i];
      const { file } = plan(src, 'HEAD', 0);
      if (!['small.mp4', 'flash.mp4', 'large.mp4', 'timing.mp4', 'tv.m3u8'].includes(file))
        throw Error('Expected a fixture');
      steps.push(['SetAVTransportURI', src], ['Play']);
    } else if (command === 'room') {
      const line = args[++i];
      const tier = args[++i];
      if (!['1', '2'].includes(line) || !['250', '10000'].includes(tier))
        throw Error('Expected a test line and tier');
      steps.push(
        ['SetAVTransportURI', '/tier' + tier + '/tv.m3u8', line === '1' ? 43879 : 43880],
        ['Play'],
      );
    } else if (command === 'seek' || command === 'wait') {
      const value = args[++i];
      const max = command === 'seek' ? 55 : 60;
      if (!/^\d{1,2}$/.test(value) || Number(value) > max) throw Error('Invalid seconds');
      steps.push([command === 'seek' ? 'Seek' : 'wait', Number(value)]);
    } else if (command === 'pause') steps.push(['Pause']);
    else if (command === 'resume') steps.push(['Play']);
    else if (command === 'stop') steps.push(['Stop']);
    else if (command === 'status') steps.push(['status']);
    else throw Error('Unknown command');
  }
  return steps;
}

function report(transport, position) {
  const state = /<CurrentTransportState>([A-Z_]+)<\/CurrentTransportState>/.exec(transport)?.[1];
  const time = /<RelTime>([0-9:]+)<\/RelTime>/.exec(position)?.[1];
  const duration = /<TrackDuration>([0-9:]+)<\/TrackDuration>/.exec(position)?.[1];
  if (!state || !time || !duration) throw Error('No transport status');
  return { state, position: time, duration };
}

async function run(steps, send, output) {
  for (const [action, value, port] of steps) {
    if (action === 'wait') await delay(value * 1000);
    else if (action === 'status') output(report(send('GetTransportInfo'), send('GetPositionInfo')));
    else send(action, value, port);
  }
}

function seekGroups(plan) {
  if (plan === 'varied') {
    let seed = 8498911;
    return Array.from({ length: 140 }, () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return [1 + Math.floor((180 * seed) / 2 ** 32) / 4];
    });
  }
  // A jump to 32 can land in a short buffered range before a gap near 33 s.
  // The middle sequence also exercises independent audio and video eviction.
  const gaps = [
    26.5, 22.5, 35.5, 32, 12.5, 16.5, 4.5, 7.5, 20.5, 40.5, 6.75, 21.5, 23, 28.25, 22, 28.25, 32.75,
    11.75, 42.5, 1.25, 16.5, 26.5, 22.5, 35.5, 32,
  ];
  if (plan === 'gaps') return gaps.map((s) => [s]);
  if (!Number.isInteger(plan) || plan < 1 || plan > 10) throw Error('Expected 1 to 10 cycles');
  const cycle = [[38], [4], [45, 22, 6], [39, 12, 46], [8], [28], [6]];
  return Array.from({ length: plan }, () => cycle).flat();
}

// A single cycle can miss a stall on a later discontinuity. Keep the decoder
// alive and measure from the last acknowledgment in each group.
async function checkSeeks(plan, send, output, options = {}) {
  const { file = '/large.mp4', wait = delay, now = () => performance.now() } = options;
  if (!['/small.mp4', '/flash.mp4', '/large.mp4'].includes(file))
    throw Error('Expected an MP4 fixture');
  const groups = seekGroups(plan);
  const read = () => report(send('GetTransportInfo'), send('GetPositionInfo'));
  if (read().state !== 'NO_MEDIA_PRESENT') throw Error('Expected idle receiver');
  const seconds = (time) => {
    const match = /^0+:00:([0-5]\d)$/.exec(time);
    if (!match) throw Error('Unexpected fixture time');
    return Number(match[1]);
  };
  try {
    await run(commands(['play', file]), send, output);
    await wait(5000);
    if (read().state !== 'PLAYING') throw Error('Fixture failed to start');
    for (const [i, jumps] of groups.entries()) {
      for (const value of jumps) send('Seek', value);
      const target = jumps.at(-1);
      const start = now();
      const until = (ms) => wait(Math.max(0, start + ms - now()));
      await until(3000);
      const first = seconds(read().position);
      await until(5000);
      const sample = read();
      const last = seconds(sample.position);
      const advanced =
        sample.state === 'PLAYING' &&
        first >= Math.floor(target) &&
        last > first &&
        last <= target + 7;
      output({ group: i + 1, target, first, last, advanced });
      if (!advanced) throw Error('No seek progress');
      await until(7000);
    }
  } finally {
    send('Stop');
    await wait(5000);
  }
  const end = read();
  if (end.state !== 'NO_MEDIA_PRESENT' || seconds(end.position) || seconds(end.duration))
    throw Error('Stale transport after Stop');
}

function guest(command) {
  const { VDA = 'vda', VEGA_EMULATOR } = process.env;
  if (!/^emulator-\d+$/.test(VEGA_EMULATOR || '')) throw Error('Simulator required');
  return execFileSync(VDA, ['-s', VEGA_EMULATOR, 'shell', command], {
    encoding: 'utf8',
    timeout: 6000,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

// Derive the receiver inside the guest. Only prevalidated fixture paths and numeric times
// can appear in the command. Keep sender and receiver addresses out of the test output.
function send(action, value, port = 43879) {
  const ns = 'urn:schemas-upnp-org:service:AVTransport:1';
  let args = '<InstanceID>0</InstanceID>';
  if (action === 'SetAVTransportURI')
    args += `<CurrentURI>http://$a:${port}${value}</CurrentURI><CurrentURIMetaData/>`;
  if (action === 'Play') args += '<Speed>1</Speed>';
  if (action === 'Seek')
    args += `<Unit>REL_TIME</Unit><Target>00:00:${value < 10 ? '0' : ''}${value}</Target>`;
  const body = `<s:Envelope xmlns:s="http://schemas.xmlsoap.org/soap/envelope/"><s:Body><u:${action} xmlns:u="${ns}">${args}</u:${action}></s:Body></s:Envelope>`;
  const response = guest(
    String.raw`a=$(awk '/\|--|\+--/ {ip=$NF} /host LOCAL/ && ip ~ /^(10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.)/ {print ip;exit}' /proc/net/fib_trie); test -n "$a" || exit 1; ` +
      `curl --noproxy '*' -s --fail --max-time 4 -H 'Content-Type: text/xml' -H 'SOAPACTION: ${ns}#${action}' ` +
      `--data-binary '${body.replace('$a', '\'"$a"\'')}' "http://$a:9958/AVTransport/action"`,
  );
  if (!response.includes(action + 'Response')) throw Error('Unacknowledged command');
  return response;
}

async function main() {
  const args = process.argv.slice(2);
  const repeated = args[0] === 'check-seeks';
  if (repeated && (args.length > 3 || !/^([1-9]|10|gaps|varied)$/.test(args[1])))
    throw Error('Expected a cycle count, gaps or varied');
  const steps = repeated ? null : commands(args);
  const app = 'com.yichuanhuang.bilibilivega.main';
  const status = guest('vlcm list --app-id ' + app);
  const row = status
    .split('\n')
    .map((line) => line.trim().split(/\s+/))
    .find((fields) => fields[0] === app);
  if (row?.[4] !== 'VISIBLE') throw Error('Expected a visible guest app');
  const output = (r) => console.log(JSON.stringify(r));
  if (repeated)
    await checkSeeks(/^\d+$/.test(args[1]) ? Number(args[1]) : args[1], send, output, {
      file: args[2],
    });
  else await run(steps, send, output);
}

if (require.main === module) {
  main().catch((error) => {
    if (error.message === 'No seek progress')
      console.error('The sender clock failed to advance. Check the last reported group.');
    else console.error('Check the command, simulator, foreground app, receiver and test port.');
    process.exitCode = 1;
  });
}
module.exports = { commands, report, run, checkSeeks, seekGroups };
