const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { join } = require('node:path');
const { tmpdir } = require('node:os');
const { createHash } = require('node:crypto');
const { spawnSync } = require('node:child_process');
const { rollingPlan, roomPlan } = require('./simulator-media.cjs');

test('the cast sender can replay only the two fixture lines and tiers', async () => {
  const { commands, run } = require('./simulator-cast.cjs');
  const sent = [];
  await run(commands('room 1 10000 stop room 2 250 stop'.split(' ')), (...args) => sent.push(args));
  assert.deepEqual(
    sent.filter(([action]) => action === 'SetAVTransportURI'),
    [
      ['SetAVTransportURI', '/tier10000/tv.m3u8', 43879],
      ['SetAVTransportURI', '/tier250/tv.m3u8', 43880],
    ],
  );
  for (const args of [
    'room 1',
    'room 0 250',
    'room 3 250',
    'room 1 ../250',
    'room 1 250;stop',
    'room 1 80',
    'room 43879 250',
    'play /tier250/tv.m3u8',
  ]) {
    assert.throws(() => commands(args.split(' ')));
  }
});

test('loopback live faults target only the selected route, tier and request', () => {
  const top = '/tier10000/tv.m3u8';
  const low = '/tier250/tv.m3u8';
  const segment = '/tier10000/chunk4.m4s';
  const delays = (name) => {
    const plan = roomPlan(name);
    return [
      plan(1, top, 'GET'),
      plan(1, top, 'GET'),
      plan(2, top, 'GET'),
      plan(1, low, 'GET'),
      plan(2, low, 'GET'),
      plan(1, segment, 'GET'),
      plan(2, segment, 'GET'),
    ].map((result) => result.status ?? result.delay);
  };
  assert.deepEqual(delays('normal'), [0, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual(delays('wait'), [2000, 2000, 0, 2000, 0, 0, 0]);
  assert.deepEqual(delays('once'), [503, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual(delays('down'), [503, 503, 0, 503, 0, 0, 0]);
  assert.deepEqual(delays('unsuitable'), [503, 0, 17000, 0, 17000, 0, 0]);
  assert.deepEqual(delays('jitter'), [17000, 0, 17000, 0, 17000, 0, 0]);
  assert.deepEqual(delays('slow'), [17000, 17000, 0, 17000, 0, 0, 0]);
  assert.deepEqual(delays('onlylow'), [503, 503, 503, 0, 0, 0, 0]);
  assert.deepEqual(delays('tier'), [17000, 17000, 17000, 0, 0, 0, 0]);
  assert.deepEqual(delays('chunks'), [0, 0, 0, 0, 0, 17000, 0]);
  assert.deepEqual(delays('secondary'), [0, 0, 17000, 0, 17000, 0, 0]);
  assert.deepEqual(delays('reverseChunks'), [0, 0, 0, 0, 0, 0, 17000]);
  assert.equal(roomPlan('reverseChunks')(2, '/tier250/init.mp4', 'GET').delay, 0);
  assert.deepEqual(delays('allslow'), [17000, 17000, 17000, 17000, 17000, 0, 0]);
  assert.deepEqual(delays('offline'), [503, 503, 503, 503, 503, 0, 0]);
  assert.throws(() => roomPlan('unknown'));
  const once = roomPlan('once');
  assert.equal(once(1, top, 'POST').status, 405);
  for (const invalid of ['/tv.m3u8', top + '?query', '/tier250/../tv.m3u8', '/tier250/chunk28.m4s'])
    assert.equal(once(1, invalid, 'GET').status, 404);
  assert.equal(once(1, top, 'HEAD').file, 'tv.m3u8');
  assert.equal(once(1, '/tier250/init.mp4', 'GET').file, 'init.mp4');
  assert.equal(once(1, top, 'GET').status, 503);
  assert.equal(once(1, top, 'GET').delay, 0);
});

test('rolling HLS shares an eight-segment clock across both fixture lines', () => {
  const base = '#EXTINF:2.000000,\n'.repeat(28);
  const plan = rollingPlan(base);
  const top = '/tier10000/tv.m3u8';
  const low = '/tier250/tv.m3u8';
  const read = (now) => plan(1, top, 'GET', now).playlist;
  // Status probes cannot start the stream.
  assert.match(plan(2, low, 'HEAD', 5).playlist, /MEDIA-SEQUENCE:0\n/);
  const first = read(10000);
  assert.match(first, /#EXT-X-MAP:URI="init.mp4"/);
  assert.equal(first.match(/#EXTINF/g).length, 8);
  assert.ok(first.endsWith('seg7.m4s\n'));
  assert.equal(read(11999), first);
  const next = plan(2, low, 'GET', 12000).playlist;
  assert.equal(next, read(12000));
  assert.match(next, /MEDIA-SEQUENCE:1\n/);
  assert.doesNotMatch(next, /seg0\.m4s/);
  const last = read(90000);
  assert.match(last, /MEDIA-SEQUENCE:19\n/);
  assert.ok(last.endsWith('seg26.m4s\n'));
  assert.doesNotMatch(last, /ENDLIST/);
  assert.equal(rollingPlan(base)(1, top, 'GET', 90000).playlist, first);
});

test('rolling HLS serves only its own initialization file and numbered fragments', () => {
  const base = '#EXTINF:2.000000,\n'.repeat(1148);
  const plan = rollingPlan(base);
  const get = (file) => plan(1, '/tier10000/' + file, 'GET', 0);
  assert.equal(get('seg1147.m4s').file, 'seg1147.m4s');
  assert.equal(get('init.mp4').file, 'init.mp4');
  for (const invalid of ['seg1148.m4s', '../init.mp4', 'seg01.m4s', 'init.mp4?q=1', 'base.m3u8'])
    assert.equal(get(invalid).status, 404);
  assert.equal(plan(1, '/tier80/tv.m3u8', 'GET', 0).status, 404);
  assert.equal(plan(1, '/tier250/tv.m3u8', 'POST', 0).status, 405);
  assert.throws(() => rollingPlan('#EXTINF:2.000000,\n'.repeat(8)), /playlist/);
});

test('both installation guides link each release package and its matching checksum', () => {
  const read = (name) => fs.readFileSync(join(__dirname, '..', name), 'utf8');
  const { version } = JSON.parse(read('package.json'));
  const build = read('docker/build.sh');
  assert.equal(read('manifest.toml').match(/^version = "([^"]+)"$/m)?.[1], version);
  const packages = [];
  for (const [profile, prefix] of [
    ['full', 'bilibili-vega'],
    ['viewer', 'bilibili-vega-viewer'],
  ]) {
    const settings = build.split(`${profile})`)[1]?.split(';;')[0] ?? '';
    const number = settings.match(/BUILD_NUMBER:-(\d+)/)?.[1];
    assert.ok(number, `Missing default ${profile} build number`);
    assert.equal(settings.match(/name=([^\s]+)/)?.[1], prefix);
    for (const target of ['aarch64', 'armv7']) {
      packages.push(`${prefix}-${version}-${number}-${target}.vpkg`);
    }
  }
  const assets = packages.flatMap((file) => [file, file + '.sha256']);
  const releases = 'https://github.com/yichuan-huang/bilibili-vega/releases';
  for (const name of ['README.md', 'README.zh-CN.md']) {
    const guide = read(name);
    const files = guide.match(/bilibili-vega-[\w.-]+\.vpkg/g);
    assert.deepEqual([...new Set(files)].sort(), packages, name);
    const tag = guide.match(/\/releases\/tag\/([\w.-]+)/)?.[1];
    assert.ok(tag, `Missing release link in ${name}`);
    for (const file of assets) {
      assert.ok(guide.includes(`(${releases}/download/${tag}/${file})`), `${name} lacks ${file}`);
    }
  }
});

// All CLI calls stay in a private fixture, including the initial connection probe.
function smoke(t, scenario, target = 'aarch64') {
  const work = fs.mkdtempSync(join(tmpdir(), 'vega-smoke-'));
  t.after(() => fs.rmSync(work, { recursive: true, force: true }));
  const pkg = 'bilibili-vega-1.0.1-1-' + target + '.vpkg';
  const digest = createHash('sha256').update('example').digest('hex');
  fs.writeFileSync(join(work, pkg), scenario === 'changed' ? 'other' : 'example');
  fs.writeFileSync(join(work, pkg + '.sha256'), digest + '  ' + pkg + '\n');
  fs.writeFileSync(join(work, 'sleep'), '#!/bin/sh\nexit 0\n', { mode: 0o700 });
  const fake = `#!/bin/sh
set -eu
echo "$*" >> calls
case "$1 $2" in
  "virtual-device status")
    case "$SCENARIO" in
      starting) echo '{"running":true}' ;;
      invalid) echo '{}' ;;
      *) echo '{"running":false}' ;;
    esac ;;
  "virtual-device start") touch started ;;
  "virtual-device stop") echo stopped ;;
  "device is-connected") test "$SCENARIO" = active || test -f started ;;
  "device is-app-installed")
    case "$SCENARIO" in
      existing) echo 'app is installed' ;;
      unknown) echo 'unknown' ;;
      *) echo 'app is not installed' ;;
    esac ;;
  "device install-app") test "$SCENARIO" != failed ;;
  "device launch-app") echo launch ;;
  "device is-app-running") echo 'app is running on Simulator' ;;
  *) exit 8 ;;
esac
`;
  const cli = join(work, 'vega');
  fs.writeFileSync(cli, fake, { mode: 0o700 });
  const result = spawnSync('sh', [join(__dirname, 'simulator.sh'), pkg], {
    cwd: work,
    env: {
      PATH: work + ':' + process.env.PATH,
      VEGA_CLI: cli,
      VVD_PATH: join(work, 'guest'),
      SCENARIO: scenario,
    },
    encoding: 'utf8',
    timeout: 5000,
  });
  assert.ifError(result.error);
  const calls = fs.existsSync(join(work, 'calls'))
    ? fs.readFileSync(join(work, 'calls'), 'utf8')
    : '';
  return { status: result.status, calls, stderr: result.stderr };
}

test('smoke test leaves an existing guest and unsuitable packages alone', (t) => {
  for (const run of [
    smoke(t, 'active'),
    smoke(t, 'starting'),
    smoke(t, 'invalid'),
    smoke(t, 'changed'),
    smoke(t, 'ok', 'armv7'),
  ]) {
    assert.notEqual(run.status, 0);
    assert.doesNotMatch(run.calls, /virtual-device (start|stop)|device (install|launch)-app/);
  }
});

test('smoke test installs only an absent app and never enumerates other devices', (t) => {
  for (const scenario of ['absent', 'existing', 'unknown', 'failed']) {
    const run = smoke(t, scenario);
    const success = scenario === 'absent' || scenario === 'existing';
    assert.equal(run.status === 0, success, run.stderr);
    assert.equal(
      run.calls.includes('device install-app'),
      scenario === 'absent' || scenario === 'failed',
    );
    assert.equal(run.calls.includes('device launch-app'), success);
    assert.equal(run.calls.match(/device is-app-running/g)?.length ?? 0, success ? 2 : 0);
    assert.doesNotMatch(run.calls, /device list/);
    for (const line of run.calls.split('\n').filter((s) => s.startsWith('device '))) {
      assert.match(line, / -d Simulator( |$)/);
    }
    assert.equal(run.calls.match(/virtual-device stop/g)?.length, 1);
  }
});
