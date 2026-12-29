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
  for (const [action, value] of steps) {
    if (action === 'wait') await delay(value * 1000);
    else if (action === 'status') output(report(send('GetTransportInfo'), send('GetPositionInfo')));
    else send(action, value);
  }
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
function send(action, value) {
  const ns = 'urn:schemas-upnp-org:service:AVTransport:1';
  let args = '<InstanceID>0</InstanceID>';
  if (action === 'SetAVTransportURI')
    args += `<CurrentURI>http://$a:43879${value}</CurrentURI><CurrentURIMetaData/>`;
  if (action === 'Play') args += '<Speed>1</Speed>';
  if (action === 'Seek')
    args += `<Unit>REL_TIME</Unit><Target>00:00:${String(value).padStart(2, '0')}</Target>`;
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
  const steps = commands(process.argv.slice(2));
  const app = 'com.yichuanhuang.bilibilivega.main';
  const status = guest('vlcm list --app-id ' + app);
  const row = status
    .split('\n')
    .map((line) => line.trim().split(/\s+/))
    .find((fields) => fields[0] === app);
  if (row?.[4] !== 'VISIBLE') throw Error('Expected a visible guest app');
  await run(steps, send, (r) => console.log(JSON.stringify(r)));
}

if (require.main === module) {
  main().catch(() => {
    console.error('Check the command, simulator, foreground app, receiver and test port.');
    process.exitCode = 1;
  });
}
module.exports = { commands, report, run };
