# Simulator regression guide

Use a separate Vega Virtual Device data directory for each measured run. Keep the same SDK image, Release target, language, network, guest state and input sequence. Check the SHA-256 file in `dist/` before launching. Use `vega device is-app-installed -d Simulator` and install the AArch64 package only when absent. The simulator smoke test in `tools/simulator.sh` reuses an existing installation and cannot establish which binary is installed in that case.

## Read-only sampling

The host observer reads the main container from `vlcm dump-state rm`. It excludes identifiers, content, network addresses and logs. It reports KiB, three media session flags as a count, and unknown quality and fps. Verify stream properties separately in the player. RSS reported as zero is unavailable. Keep swap and graphics values of zero.

The optional `system` object reports guest-wide `availableKiB`, `anonymousKiB` and `sharedKiB` from `/proc/meminfo`. Its `fullPressureUs` field is the kernel's cumulative full memory pressure time from `/proc/pressure/memory`. Compare deltas within one guest boot. Unavailable fields are null. These measurements overlap with process memory. Keep them separate from the foreground total. If a test becomes unresponsive, compare a run without screenshots or tree queries and check lifecycle events before attributing the failure to the application.

Use an absolute path to the SDK CLI in `VEGA_CLI` if it is outside PATH. For a faster connection, set `VDA` to the local SDK adapter and `VEGA_EMULATOR` to the emulator serial shown by that adapter. The observer rejects non-emulator serials. A local marker file enables measurement. Keep the marker, configuration and output outside the checkout.

```sh
project=$PWD
work=$(mktemp -d)
cd "$work"
touch .measure-memory
node "$project/tools/simulator-observer.cjs"
node - "$project" <<'NODE'
const fs = require('node:fs');
const project = process.argv[2];
const revision = require('node:child_process').execFileSync(
  'git', ['-C', project, 'rev-parse', 'HEAD'], { encoding: 'utf8' }
).trim();
const env = {
  platform: 'simulator', arch: 'aarch64', system: 'Vega 2.0.15159', build: 'Release',
  scene: 'guest home', network: 'guest', sample: 'page one', quality: 'unknown',
  fps: 'unknown', comments: 'off', visibility: 'foreground', patch: 'none'
};
const config = {
  env, revision, observer: project + '/tools/simulator-observer.cjs',
  roles: ['main'], phase: 'play', count: 61, unit: 'KiB'
};
fs.writeFileSync('settings.json', JSON.stringify(config), { mode: 0o600 });
NODE
node "$project/tools/memory-sample.cjs" settings.json guest.json
rm .measure-memory
```

Set the revision to the package source if it differs from HEAD. The sampler takes its first reading immediately. The example uses the measured phase for all 61 samples over five minutes. Change the scene and labels for other runs. Compare matching recordings with `node tools/compare-memory.cjs baseline.json candidate.json` from the checkout. Residuals need warm and exit phases on a common monotonic timeline. Record any missing samples and restarts. The comparison counts missed five-second intervals, allowing ordinary scheduling jitter.

## Playback checks

- Start in a fresh Chinese guest profile. Check paging, all grid sizes, card focus after Back, and short and held OK. A held press should keep focus until release, open the card menu once and wait for another OK.
- Use the same public episode and track for paired runs. Open it once before timing, return to Continue Watching, idle for at least a minute, then repeat 20 times at twelve-second intervals. Check the picture, clock and focus each time. Check media flags after 1.2 and 4 seconds outside playback. Sample another five minutes after exiting.
- Check Home during load, playing, switching sources and paused. Record whether the app process survived. On return, verify the VOD confirmation before OK, the part and restored progress. Check that active live playback resumes automatically and a paused room waits. Check that a new explicit link wins.
- Check SDK incident reasons separately from the UI result. A successful cold return can hide `ReclaimMediaResource`. On a fresh guest, export to a private empty directory using `vega device copy-logs -d Simulator -a SYSTEM_TOMBSTONE/acr --directory "$work"`. Run `node tools/simulator-incidents.cjs "$work"` from the checkout. It reads the first 8 KiB of each file and counts matching text headers by reason. Check the export status and file count before interpreting zeros. Missing or unreadable records are inconclusive. Record app state and test phase separately, then discard the raw files. [Vega crash reasons](https://developer.amazon.com/docs/vega/2.0/acr-summary-report)
- Enter a live room from a category and by search. Check line switching, unavailable manual quality, auto mode and no reset while a higher tier is unavailable. Exercise ten minutes each without overlays, with danmaku and with chat. Note source changes and room closure. Measure grid and player key response from command dispatch to the first observed focus change, then verify the final focus.
- Use local synthetic media for deterministic cast and outage tests. Check 720p, 1080p60, 4K30 and two-second HLS segments. Include Stop and immediate replay, one 503, a 16-second outage, a 16-second delay on every attempt and Stop while a 24-second response is pending. A stopped sender must see zero position and duration.
- On exit remove only the test reverse mapping, end the Appium session, restore the previous automation flag, stop the isolated simulator and remove temporary samples. Never publish screenshots, sender addresses, signed links, raw device output or account data.
