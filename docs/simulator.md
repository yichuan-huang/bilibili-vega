# Simulator regression guide

Use a separate Vega Virtual Device data directory for each measured run. Keep the same SDK image, Release target, language, network, guest state and input sequence. Check the SHA-256 file in `dist/` before launching. Use `vega device is-app-installed -d Simulator` and install the AArch64 package only when absent. The smoke test in `tools/simulator.sh` checks the AArch64 filename and adjacent SHA-256 file, then checks both the virtual device status and the Simulator connection. A custom guest can be connected while the status reports no running instance. The smoke test leaves a connected guest alone. If the dedicated directory contains an earlier app installation, the smoke test launches it without replacement and cannot establish which binary is installed.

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

For residual memory, replace the top-level `phase` and `count` with `phases`. The following plan takes 12 warm samples, 48 during a four-minute sequence of plays and exits, then 60 during five minutes of idle time.

```json
{
  "phases": [
    { "phase": "warm", "count": 12 },
    { "phase": "play", "count": 48 },
    { "phase": "exit", "count": 60 }
  ]
}
```

The first play sample is due at 60 seconds and the first idle sample at 300 seconds. Start and end the workload on the same schedule. The sampler labels observations without issuing any input. Check the actual playback flags and report late transitions. Use the same schedule for each version and keep foreground and background recordings separate. Each phase can appear once in order, with at most 7,200 samples in total. The comparison subtracts the warm median from the exit median, using up to the last minute of each phase.

## Playback checks

- Start in a fresh Chinese guest profile. Check paging, all grid sizes, card focus after Back, and short and held OK. A held press should keep focus until release, open the card menu once and wait for another OK.
- For quick input after Back, start on Popular in the three-column layout. Record the first two card bounds. Cast the local 720p clip, wait for three media flags and a playing transport at three seconds, then send Back with `inputd-cli button_press KEY_BACK`. Use the return of that command as the timing reference. In each round test no further input, then Right after 30, 80, 120, 200 and 350 ms on separate plays. Repeat six rounds. Dispatch Right independently of Appium polling. Sample focus over two seconds from Back dispatch and check the final bounds. Expect the original card with no input and exactly one step otherwise. Restore the first card before the next play. Record the actual dispatch times, command durations and residual flags. A key sent before Back completes is a separate overlap case.
- Use the same public episode and track for paired runs. Open it once before timing, return to Continue Watching, idle for at least a minute, then repeat 20 times at twelve-second intervals. Check the picture, clock and focus each time. Check media flags after 1.2 and 4 seconds outside playback. Sample another five minutes after exiting.
- Check Home during load, playing, switching sources and paused. Record whether the app process survived. On return, verify the VOD confirmation before OK, the part and restored progress. Check that active live playback resumes automatically and a paused room waits. Check that a new explicit link wins.
- Check SDK incident reasons separately from the UI result. A successful cold return can hide `ReclaimMediaResource`. On a fresh guest, export to a private empty directory using `vega device copy-logs -d Simulator -a SYSTEM_TOMBSTONE/acr --directory "$work"`. Run `node tools/simulator-incidents.cjs "$work"` from the checkout. It reads the first 8 KiB of each file and counts matching text headers by reason. Check the export status and file count before interpreting zeros. Missing or unreadable records are inconclusive. Record app state and test phase separately, then discard the raw files. [Vega crash reasons](https://developer.amazon.com/docs/vega/2.0/acr-summary-report)
- Enter a live room from a category and by search. Check line switching, unavailable manual quality, auto mode and no reset while a higher tier is unavailable. Exercise ten minutes each without overlays, with danmaku and with chat. Note source changes and room closure. Measure grid and player key response from command dispatch to the first observed focus change, then verify the final focus.
- Use local synthetic media for deterministic cast and outage tests. Check 720p, 1080p60, 4K30 and two-second HLS segments. Include Stop and immediate replay, one 503, a 16-second outage, a 16-second delay on every attempt and Stop while a 24-second response is pending. A stopped sender must see zero position and duration.
- On exit remove only the test reverse mapping, end the Appium session, restore the previous automation flag, stop the isolated simulator and remove temporary samples. Never publish screenshots, sender addresses, signed links, raw device output or account data.

### Focus and memory after leaving playback

1. For real video, start at the top left of Popular in the three-column layout. Play, verify motion, press Back, then send Right. Repeat with Down, Left and Up to return to the start. Use four circuits, rotating a 0, 30, 80 or 120 ms delay after the Back command returns. Verify each first picture, the final card at two seconds, media flags and PSS. A focus change on a header or a second key to recover focus counts as a miss.
2. To compare Home during casting, run the 36 quick exits first. Alternate three pairs of `large.mp4` and `tv.m3u8`. Check for PLAYING and three media flags at five seconds, then an advancing clock at seven seconds. Press Home and sample app state, flags, PSS and USS after 0.48, 0.95, 1.45, 1.95, 2.45, 3.9, 5.6 and 9.7 seconds. At ten seconds launch the app again. Time the return to the first card. Verify empty transport, zero position and duration and no active player.
3. For a second interruption test, alternate Back and sender Stop four seconds into a cast. Immediately follow each with Home. Use one 4K pair followed by one 720p pair, then repeat. Repeat the checks after six seconds in the background.
4. Compare process identity locally across a visit and check for missing observations during the visit. A reused application instance identifier can hide a cold return. Count process loss separately, exclude missing PSS from statistics and include cold launch times in the overall return distribution. Report warm-only timings separately. Keep process identifiers and SDK exports private.

### Comparing background reclamation

For a short comparison against [build 90](verification.md#delivery-verification--101-build-90), use the [loopback setup](#reproduce-the-cast-checks). Run the control, the candidate twice, then the control. Give each run its own empty profile. Within a run keep the same app process and use `/tv.m3u8` three times, `/large.mp4` once, then `/tv.m3u8` and `/large.mp4` once each.

1. Record the initial idle library PSS and USS. Start the clock at `cast_fixture play /tv.m3u8`, substituting the input for each trial. Read media flags and memory near 0.78, 1.35, 2, 3, 4, 5, 6, 8, 10, 12, 14 and 15.25 seconds. At 3 and 15.25 seconds run `cast_fixture status`. Confirm the position advances to at least 13 seconds of the 56-second clip and all three media flags remain present at the last check.
2. At 16 seconds send `inputd-cli button_press KEY_HOMEPAGE` inside the test guest. Sample at 0.4, 0.85, 1.3, 1.9, 2.55, 3.8, 5.9 and 7.8 seconds from the command. Record the first background sample with zero flags and retain the final sample for comparison. Record any missing process or playback failure separately. A low reading from a failed play cannot demonstrate savings.
3. At 9 seconds launch the app with `vlcm launch-app pkg://com.yichuanhuang.bilibilivega.main --singleton`. Compare the process locally. Check for zero flags and `NO_MEDIA_PRESENT` after three seconds. Allow another 2.5 seconds before the next cast. Compare matching positions in both orders, including HLS after 4K.
4. To check a delayed Home separately, repeat with 4K then HLS. Press Back at 16 seconds, check the idle library at 4.5 and 10 seconds and send Home at 11 seconds after Back. Use the same background and return schedule.

If the last transport read is missing, the position is still zero or any media flag is absent, record the missed start before sending Home. Keep the clip open and check again at 18, 22, 26, 30, 34, 36 and 40 seconds from play until all flags and a positive position appear. This spans the 35-second startup timeout. Record late recovery separately and keep that visit out of the 16-second memory comparison. See the [build 102 example](verification.md#one-collection-after-adapter-release).

### Live quality and media errors

For the [build 103 live check](verification.md#build-103-long-cs2-session), match the guest search card by its two visible labels. Check actual tier, line, drops and clock at both ends of the session. Compare image crops at seconds 20 and 22 of each minute. Check chat status and the presence of messages at second 33 with chat open. Record only counts. Sample flags every second in addition to the five-second memory observer. Keep each ten-minute window separate and exclude time spent changing menus.

An old chat list can remain visible after the socket stops. Compare the visible sidebar rows at seconds 28 and 33 in memory, then discard both samples. Store only booleans for connection, nonempty rows, changed rows and the incomplete-data error. A quiet room can have unchanged rows with a working socket. Always check media separately. Use synthetic packets for incomplete lengths, compressed batches, reconnect limits and cancellation with `npm run test:soak` and `npm run test:client`.

After Home, sample at 0.4, 0.85, 1.3, 1.9, 2.55, 3.8, 5.9, 7.8 and 10 seconds, then every five seconds through 55 and once at 58 seconds. Relaunch at 60 seconds. Measure time to visibility and to three media flags separately. Check motion, the clock and the selected line after the first full read. A slow return warrants a repeat on the same guest before changing the retry policy. Keep the slow result in the record.

1. From the upper left of the three-column live page, visit the top row from left to right, then the lower row from right to left. On each visit allow 39 seconds for a picture. Check motion, quality, line and clock separately. Note Retry or offline even if no picture appears. Return and verify both card identity and media release. Treat changed recommendation lists as different samples.
2. Find a playing room that offers Original in its menu but delivers a lower tier. Choose Original, reopen the menu, and sample the clock, preferred and actual tiers and line every four seconds for 168 seconds. Sample the three playback flags at 250 ms intervals. This spans the initial 45-second check and the next 90-second interval after an unavailable offer. Verify the clock continues on the lower tier. Record any stall, line change, confirmed upgrade or room closure separately. Restore Auto afterwards.
3. If a room ends, verify the offline label, zero flags and no automatic reopen. A user Retry should recheck availability. If playback fails with error 3, compare a known local clip in the same guest with a video-only copy. For a generated MP4, use `ffmpeg -i input.mp4 -map 0:v:0 -c copy silent.mp4` in a private directory and compare packet hashes with `ffmpeg -i input.mp4 -map 0:v:0 -c copy -f hash -` on both files. Use the same sender and path for both runs. Keep any system audio measurements local and retain only aggregate counts.
4. Run `npm run test:client` for deterministic recovery cases. The fixtures drive native error callbacks, an unavailable higher tier, a confirmed upgrade and a second failure. Check that a late event from the retired player cannot trigger an extra retry.

### Two live origins

Use this optional experiment for a controlled outage. It requires a private AArch64 diagnostic package. Keep the release checkout and both distribution packages unchanged. The fixture uses the same 56-second H.264/AAC HLS recording for both tiers. It exercises real HTTP, startup, the decoder, line selection and the quality menu. It cannot measure a bitrate change or how far playback is behind a live event.

1. Extract the chosen revision with `git archive` into an empty directory. In that copy return six synthetic rooms from the `live` branch of `listVideos` with numeric IDs 1–6 and short titles. Have `roomOffline` return false. Leave chat off. In `playback` replace only the `getRoomPlayInfo` request and its assignment with the following response. Keep `selectLivePlayback` and the production player intact.

   ```ts
   const tier = qn && qn < 10000 ? 250 : 10000;
   const codec = {
     codec_name: 'avc', current_qn: tier, accept_qn: [10000, 250],
     base_url: '/tier' + tier + '/tv.m3u8',
     url_info: [43879, 43880].map(port => ({host: 'http://127.0.0.1:' + port, extra: ''})),
   };
   const res: Fields = {
     live_status: 1,
     playurl_info: {playurl: {
       stream: [{format: [{format_name: 'fmp4', codec: [codec]}]}],
       g_qn_desc: [{qn: 10000, desc: 'Original'}, {qn: 250, desc: '250'}],
     }},
   };
   ```

2. Build in that directory with `docker compose run --build --rm -T -e VEGA_TARGET=aarch64 build sh docker/build.sh`. Record the source, local changes and diagnostic digest. Use a new empty guest. Return to the original checkout and run `node tools/simulator-media.cjs --rooms` in an interactive terminal. It prints two loopback ports. Follow the emulator and port checks below, mapping guest 43879 to line 1 and 43880 to line 2 with separate `reverse --no-rebind` calls. Remove only successful mappings at the end. Stop the server with Ctrl+C.
3. Enter one profile name in the server terminal before pressing OK on the first room. Each selection resets the first failure. Start timing at the OK command. Poll every 250 ms until two successive three-flag observations, a terminal prompt or 42 seconds. Check picture changes 1.55 seconds apart and inspect quality and line. Press Back and verify the original card and zero flags after two seconds. Repeat the same order on both packages.

| Profile | Playlist response unless otherwise noted |
| --- | --- |
| `normal`, `wait` | Immediate on both origins, or two seconds on the primary |
| `once`, `down` | HTTP 503 on the primary for one request or every request |
| `unsuitable`, `jitter` | One primary 503 or 17-second delay, then success. Secondary delayed by 17 seconds |
| `slow`, `chunks` | Primary delayed by 17 seconds for playlists or for media segments only |
| `secondary`, `reverseChunks` | Same delays applied to the second line only |
| `onlylow`, `tier` | Both high-tier origins return 503 or take 17 seconds. The low tier works |
| `offline`, `allslow` | All playlists return 503 or take 17 seconds. Select `normal` before manual Retry |

For a [warm return](verification.md#how-a-warm-return-repeated-a-live-outage), send Home seven seconds after the first full read. After nine seconds relaunch the same app. Measure from dispatch, verify the same process and check motion after the flags return. First use the same profile both ways. Then switch `slow` to `secondary` and `chunks` to `reverseChunks` while away. These reversals exercise a stale preference when the primary has recovered. For `tier` to `normal`, watch the lower tier for at least 50 seconds after return to check the automatic upgrade. Press Back and wait for the initial card and zero flags between cases.

Also use `allslow` and press Back at two seconds. Check again after the late reply. Repeat with immediate replay on `normal`. Record any cleanup timeouts separately from the final media flags. Discard the instrumented copy and test only unmodified releases against public rooms.

For repeatable cancellation timing, observe only when the local server receives the first delayed GET. Test a delay on the initial playlist, then on the initial segment. In each case press Back 0.15, 1.75, 3.7, 4.4 and 5.3 seconds after that request on separate visits. Wait for the exact card bounds, select `normal` and dispatch OK immediately. Record Back to card and OK to the first three flags separately. Compare cropped pictures 1.55 seconds apart. Verify the same process, zero flags and the same card on exit. Check once more after 17 seconds. Count playlist and first-segment requests on the healthy path to catch a late retry even when the picture is correct.

For a check using the release package, use the cast receiver with the same two origins. Under `tier`, start the high playlist on the first origin. Under `chunks`, the first playlist should load but its segments are slow. In both cases try controller Stop and remote Back while loading. After checking a clear transport, start the lower playlist on the second origin. It works in both profiles. Both tiers use the same media. Inspect the picture, playback clock, counters and late responses separately.

With both mappings active, the following command uses only the two fixed line and tier numbers. The room command tests a receiver with HLS input. Its job is to verify cancellation and a fresh start. It does not select a Bilibili room or invoke the live quality controller.

```sh
node tools/simulator-cast.cjs room 1 10000 wait 2 stop status room 2 250 wait 3 status wait 3 status stop wait 1 status
```

## Reproduce the cast checks

The following optional host tools use Node, FFmpeg with libx264 and drawtext, and the SDK's VDA. Start with a dedicated guest, the app visible and the receiver enabled. Use a private network. The host serves generated media only on loopback. Leave the first command running in a separate terminal until testing ends.

```sh
node tools/simulator-media.cjs
```

It creates three 56-second H.264/AAC clips, a separate audio timing control and a two-second fMP4 HLS playlist from the 1080p60 clip. The source frame number is printed on the picture. A flash and a tone coincide every two seconds. The command prints the host port after generation. Stop with Ctrl+C to delete the temporary media.

Set `VDA` to the SDK's adapter executable, `VEGA_EMULATOR` to the dedicated emulator entry and `MEDIA_PORT` to the printed port. The sender accepts only emulator targets, synthetic media paths and bounded seek and wait times. It sends commands from the guest to the foreground app and prints only state, position and duration. Run the following from the project root in a second shell. The cleanup trap removes only the mapping created by this run. If the port is in use, leave the existing mapping in place.

```sh
(
  set -eu
  export VDA VEGA_EMULATOR
  printf '%s\n' "$VEGA_EMULATOR" | grep -Eq '^emulator-[0-9]+$' || exit 2
  printf '%s\n' "$MEDIA_PORT" | grep -Eq '^[0-9]+$' || exit 2
  "$VDA" -s "$VEGA_EMULATOR" reverse --no-rebind tcp:43879 "tcp:$MEDIA_PORT"
  trap '"$VDA" -s "$VEGA_EMULATOR" reverse --remove tcp:43879' EXIT
  cast_fixture() { node tools/simulator-cast.cjs "$@"; }
  cast_fixture play /small.mp4 wait 2 status stop play /small.mp4 wait 2 status stop wait 1 status
  cast_fixture play /flash.mp4 wait 4 pause wait 2 status resume seek 38 wait 5 status stop
  cast_fixture play /large.mp4 wait 6 status seek 38 wait 5 status seek 45 seek 22 seek 6 wait 6 status stop
  cast_fixture play /tv.m3u8 wait 15 status stop wait 1 status
  cast_fixture play /once1/tv.m3u8 wait 19 status stop
  cast_fixture play /hold1/tv.m3u8 wait 36 status stop
  cast_fixture play /slow1/tv.m3u8 wait 38 status stop
  cast_fixture play /late1/tv.m3u8 wait 13 stop wait 19 status
)
```

Use a new one- or two-digit suffix on another run against the same server. `once` returns HTTP 503 on the first GET for segment five. `hold` withholds segment six for 16 seconds from its first GET. `slow` delays each attempt for segment six by 16 seconds. `late` delays each by 24 seconds. HEAD requests do not consume faults. Verify picture movement, flags and audio separately. An acknowledged command alone does not prove playback.

### Seek and completion checks

For an additional session, use the same subshell, mapping and cleanup above. Replace the eight playback lines with the following commands. The first two clips exercise the same jumps in both directions. Each three-command burst should settle on its final target. For a timed run, poll after the last Seek acknowledgment for up to eight seconds. Record the first PLAYING position one to six whole seconds past the target, then compare two pictures 1.2 seconds apart. Verify both movement and the final clock. A sender can report PLAYING on a frozen picture.

```sh
for clip in flash.mp4 large.mp4
do
  cast_fixture play "/$clip" wait 4 seek 38 wait 6 status seek 4 wait 6 status \
    seek 45 seek 22 seek 6 wait 6 status seek 39 seek 12 seek 46 wait 6 status \
    seek 8 wait 6 status seek 28 wait 6 status seek 6 wait 6 status stop wait 1 status
done
cast_fixture play /small.mp4 wait 4 seek 52 wait 14 status resume wait 5 status stop
cast_fixture play /flash.mp4 wait 4 seek 52 wait 14 status seek 12 wait 3 status resume wait 5 status stop
cast_fixture play /tv.m3u8 wait 4 seek 52 wait 14 status seek 12 resume wait 5 status stop
```

After a natural finish expect STOPPED and no active playback flags. Play should start again, a single Seek should wait at the requested time, and Seek immediately followed by Play should advance from there. Test the TV remote separately by pressing OK on the end screen. After an explicit Stop, expect NO_MEDIA_PRESENT with zero time and duration.

### Offline MP4 integration

With the same FFmpeg requirements and the lockfile installed, run this optional test from the project root. It generates media in a temporary directory and does not require the Vega SDK, an emulator or a network connection.

```sh
node --require ./tools/register.cjs --test tools/mp4-seeks.test.cjs
```

The production reader and MP4Box process the same 140 varied targets for each of the three MP4 resolutions. The test checks each emitted sample byte for byte against the source. It estimates buffered intervals from composition timestamps, merges gaps up to 40 ms, and requires coverage for both tracks at each jump and four seconds later. Each summary gives a sample count, total requested MiB including rereads and the largest source input retained just before reindexing. These metrics describe the demuxer. Measure decoder behavior, asynchronous removal and process memory separately on the simulator.

### Repeated 4K seeks

Use the same subshell with a fresh idle receiver. Replace the playback commands with the following line to run 35 groups in one sender session.

```sh
cast_fixture check-seeks 5
```

One to ten cycles are supported. A cycle contains the seven groups above, including both three-command bursts. The sender starts `large.mp4`, waits five seconds and times each group from the last Seek acknowledgment. It prints the group number, final target, positions at three and five seconds and whether the clock advanced. It expects the first reading at or beyond the target, a later reading within seven seconds of the target and a PLAYING state. A group takes about seven seconds plus command latency. The check stops on the first failure. At the end it sends Stop and checks for an empty transport with both times zero after five seconds.

To exercise gaps between buffered ranges, run this command on a fresh guest with the same fixture mapping.

```sh
cast_fixture check-seeks gaps
```

The 25 targets begin at 26.5, 22.5, 35.5 and 32 seconds. The fourth jump can land in a short range with no path to the next fragment. Another sequence tests a jump when only one of the tracks covers the target. The first four targets repeat at the end. The receiver rounds down to whole seconds in its status, so a seek to 22.5 s can initially report 22 s. The second reading must show progress.

For a longer test, use a fresh guest for each of the following runs. Each command uses the same fixed seed to issue 140 jumps in quarter-second increments and takes about 17 minutes. Without a path the sender uses the 4K file. The second and third commands exercise 1080p60 and 720p30.

```sh
cast_fixture check-seeks varied
cast_fixture check-seeks varied /flash.mp4
cast_fixture check-seeks varied /small.mp4
```

For the varied measurement, compare the video area at 4 and 6.15 seconds in groups 5, 12, 19 and every seventh group thereafter. Exclude the controls, which can change over a frozen picture. A second check is the number printed on the source frame. Check flags, progress and process identity separately at 2, 3, 4, 5 and 6.15 seconds. Expect a single sender session even if the app renews the decoder during a jump.

Use a separate observer for memory and session flags. For the shorter seven-group cycles, compare pictures near 5 and 6.35 seconds after the fifth group in each cycle. Keep the pictures private. If the command fails, check receiver state and process continuity before retrying. A clock reading alone cannot confirm motion or sound.

The release keeps its decoder for at least 32 MP4 discontinuities. The next unbuffered target replaces both the decoder and video surface. When checking the new session, verify that a late callback from the old surface does not blank the picture. Also check Stop, a new cast of the same file, and an uninterrupted play through the end of the file. Compare guest shared memory in a separate run without frequent screenshots. See [the accelerated comparison](verification.md#surface-lifetime-during-repeated-decoder-changes) for the distinction between shared memory in the guest and the app's PSS.

### Paced 4K reads

To check a shorter prefetch window, use the same subshell and replace the playback lines with these three runs. Each response waits for its byte count at 25 Mbit/s before transmission. Real throughput also includes request, file and transport overhead. The first range starting at or beyond 48% of the file waits an additional zero, three or eight seconds, indicated by the digit after `p`. Change the final run number on each repeat with the same server.

```sh
cast_fixture play /p01/large.mp4 wait 51 status stop wait 5 status
cast_fixture play /p31/large.mp4 wait 51 status stop wait 5 status
cast_fixture play /p81/large.mp4 wait 51 status stop wait 5 status
```

For the full check, read status and playback flags in a second terminal once per second. Record clock stalls and delayed startup separately. Sample pairs of pictures at seconds 5–6, 32–33 and 47–48. Where window-scoped audio capture is available, measure tone spacing from seconds 18 through 38. A typical gap on the source is two seconds. Stop after 51 seconds, check the idle state after five seconds and compare versions with the same warm-up.

For a combined interruption, use a fresh fault suffix. Start the same source, jump at four and eight seconds, then sample through second 41. The command below approximates the timing because each sender request also takes time.

```sh
cast_fixture play /p82/large.mp4 wait 4 seek 2 wait 4 seek 12 wait 33 status stop wait 5 status
```

Check tone intervals from seconds 10 to 36. Record stalls and time to recovery even when the final status is PLAYING. Compare a control with ten seconds of prefetch under the same network conditions. A jump can discard data downloaded before the interruption.

### Low-frequency video comparison

Use a fresh guest for each build and run. Wait on the first Popular card with the receiver active. Sample the main app at 0, 5, …, 55 seconds. Then play `small.mp4`, `flash.mp4`, `large.mp4` and `tv.m3u8` in that order. Start one every 56 seconds. Inspect the transport, media flags, process continuity, PSS, USS and guest pressure 5, 10, …, 45 seconds after each start. Send Stop at 47 seconds and check again 1.3 and 4 seconds after its acknowledgment. Finish with twelve more idle samples at five-second intervals.

For each file, compare two pictures about 1.4 seconds apart near the five- and forty-second checks. Use only the simulator window for a nine-second audio observation after the ten-second check. Count buffers above the silence threshold locally and discard their contents. Keep pictures and sound out of the test record. Record whether the clock moved at each check and whether the Stop response stayed empty. Compare at least two runs per build and report small samples as such.

For the order control use another fresh profile with the same timing. Play `tv.m3u8` three times, then alternate `large.mp4` and `tv.m3u8` twice. Compare the first three HLS sessions separately from HLS after a 4K source. Measure another idle minute after the last Stop. Native buffer reuse can change the measurement after a switch.

Rapid repeated simulator screenshots can increase guest shared memory by hundreds of MiB. In that case, stop intensive captures and check the available memory and full pressure counter. A simultaneous fall in application PSS may reflect system reclamation. Repeat the comparison without the pressure spike before drawing a performance conclusion.

### Repeating a live memory test

For [unmodified packages](#comparing-cover-cleanup-in-unmodified-packages), use the cast receiver. To exercise live return with no public requests, follow the [two live origins](#two-live-origins) procedure with the six synthetic rooms in a private copy, Auto quality and both overlays off. In either case start the rolling server from the checkout. Allow about 1.6 GB of temporary storage and install FFmpeg as for the [cast checks](#reproduce-the-cast-checks).

```sh
node tools/simulator-media.cjs --rolling
```

Map the two printed loopback ports to guest 43879 and 43880 as above. Enter `reset` in the server terminal before each cast or live relaunch. The first playlist GET starts the shared clock. HEAD requests leave it unchanged. For an unmodified app, run `node tools/simulator-cast.cjs room 1 10000` with the verified simulator variables set. No diagnostic package is needed for this path. Stop the server with Ctrl+C and remove only the reverse mappings made for this run.

The server remuxes 41 copies of the 56-second 1080p60 sample into one continuous fMP4 timeline. Both tier labels use the same input. Only the init file, numbered fragments and eight-entry rolling playlist are served. The sequence advances every two seconds, without caching, a VOD type or an end marker. Stop before the 38-minute mark. The window stops advancing near the end of the recording.

Begin sampling six seconds after readiness. Check flags once a second, memory every fifth sample and motion twice per minute. After 180 seconds press Home for 12 seconds. Check background memory at ten seconds. Launch the same app, repeat, then confirm a final return and Back. For the mixed-media test, wait for the library and run HLS, 4K MP4, HLS and 4K MP4 using the [cast schedule](#comparing-background-reclamation). Use a separate mapping for the cast server. Keep failed starts out of memory comparisons and record them separately. Repeat with an empty profile for each build.

### Repeated Home during the same live session

Use the [rolling stream](#repeating-a-live-memory-test) in one process. Reset the playlist clock at every launch. For each open or return, time the first of two consecutive full readings 250 ms apart, compare a pair of pictures and read all three flags again after seven seconds.

1. From that point, sample the foreground once a second for 180 seconds on the first play and 12 seconds on subsequent plays. Compare two pictures at seconds 5 and 7 of each 30-second interval, including the short intervals.
2. Press Home for 11 seconds. Record the first background sample with no media and both PSS and USS at ten seconds. Launch the same client. Verify that the process survived and that playback resumed automatically.
3. Repeat through 12 Home visits. After verifying the last return, press Back and check the card, flags and memory after ten quiet seconds. Keep the first and last measurements as well as the ordered series. Check whether any early growth continues across later visits. A short repeat sequence cannot prove or exclude a leak.

### Locating retained anonymous pages

Use a private archive for this diagnostic. Keep the normal release packages free of probes. Run the repeated Home sequence above with no chat or comments. Compare the external ten-second PSS sample with a second reading at the start of the next active callback, before mounting the player.

1. Take `mallinfo2()` and capture [`malloc_info(0, stream)`](https://www.man7.org/linux/man-pages/man3/malloc_info.3.html) in memory. For each arena record the current size, protected extent and total fast and rest free bytes. Keep separately mapped allocations in their own column. Allocator free space can include nonresident pages.
2. Sum PSS and private dirty pages from [`/proc/self/smaps`](https://www.kernel.org/doc/html/latest/filesystems/proc.html) by class. On this AArch64 guest, keep the main heap separate. For secondary heaps, compare the **multiset** of anonymous writable extents starting on 64 MiB boundaries against the protected extents in the allocator snapshot. Verify the match each time. Alignment alone cannot identify an allocator on another system. Combine equal sizes and leave any ambiguous individual assignment unresolved.
3. Compare changes across visits 1, 6 and 12. Compare the sum of mapping PSS with the external reading as a cross-check. Report changes in resident pages and allocator bytes in use separately. They overlap. Log only counts and sizes in KiB. Never write memory addresses, XML, mapping text, media addresses or frame contents to the repository.

For a stage comparison, take separate snapshots before requesting the first full media fragment, after receipt but before letting the player consume it, during playback and on return. Keep the initialization segment separate and count all concurrent fragments behind the same gate. Exclude these delayed opens from timing comparisons. Repeat any candidate with ordinary playback and no memory probes before drawing conclusions.

### Estimating resident free space

The offline helper in [compare-memory.cjs](../tools/compare-memory.cjs) uses the two numeric snapshots described above. Run it outside playback. Exclude arena zero, the main heap ranges, direct allocations and any aligned region whose size never appears in the secondary arena list. Reject an extra match of a size that does occur. Do not guess individual assignments when several extents have the same size.

For each secondary arena, use the protected extent, current size and sum of the fast and rest free sizes. Truncate to KiB after summing the free sizes. For each corresponding mapping, use its length, PSS and private dirty size. The helper rejects samples where PSS differs from private dirty or the size counts disagree.

```sh
node - <<'NODE'
const { estimateSecondaryHeaps } = require('./tools/compare-memory.cjs');
console.log(estimateSecondaryHeaps({
  unit: 'KiB',
  arenas: [{ extent: 2048, current: 1792, free: 1536 }],
  mappings: [{ extent: 2048, pss: 1280, privateDirty: 1280 }],
}));
NODE
```

For each extent size, subtract the group's full capacity outside reported free blocks from its total PSS. Add only positive differences. In the example, at most 512 KiB lies outside free blocks, leaving an estimated minimum overlap of 768 KiB. The calculation allows all bytes beyond the current heap size to be resident. Equal sizes are pooled. It needs no memory addresses.

Interpret `minimumFreePss` as a lower estimate under this accounting model. The two snapshots occur in sequence. Concurrent work, the probe itself, allocator metadata and rounding can change the estimate. Free blocks can share a page with data in use. This figure overlaps PSS and cannot predict what a trim will return. See the [repeated measurements](verification.md#resident-pages-in-free-blocks).

For [the simulator's glibc 2.35 split](verification.md#resident-space-at-the-ends-of-secondary-heaps), first confirm the runtime version. Sum each heap's `total` values inside `<sizes>`, including `<unsorted>`. Subtract that sum from the fast and rest free total **in bytes**, then truncate the two parts separately to KiB. Reject negative remainders or a difference greater than 1 KiB between the sum of the truncated parts and the truncated total. Repeat the helper twice with the same mappings and capacities, replacing `free` with each part in turn. Only interpret `minimumFreePss` from the subset runs. The resulting `inUse` would also include the excluded free blocks. The two lower estimates need not add up to the lower estimate for all free blocks.

### Separating transfer, append and media size

Use a new simulator profile for each condition. Start with the original 1920 × 1080, 60 fps, 5,300 kbps target and two-second fragments. Check that the same audio and video tracks advance after every return. Compare PSS and USS as well as the matched heap sizes. A different resident share of the same file-backed libraries can shift PSS across profiles.

- To vary only transfer granularity, read **local synthetic data only** in 128 KiB pieces. Prefix each response with the original fragment length as a little-endian 32-bit integer. Check the length and final short piece, assemble one exact-length byte array in order and pass the full buffer to the original media engine. Count requests per fragment. This control intentionally increases the request count. Never send this request pattern to a public origin.
- To vary only the size passed to the media API, keep the original full network responses and use an exact byte copy for each partial write. The Vega adapter uses the full backing buffer of a typed array. A subarray alone would repeat bytes. Wait for the previous operation to complete and check for failed or interrupted media.
- For a source control, repeat the [fixture generator](../tools/simulator-media.cjs) with one input changed at a time. Keep 60 fps, the same audio markers, two-second GOP, encoder preset and eight-entry rolling playlist. Compare 1280 × 720 at the original bitrate with 1920 × 1080 at a 1,350 kbps target. To change only segment duration, remux the original sample with four-second cuts and advance the playlist every four seconds. Verify actual stream metadata and fragment sizes. These controls are diagnostic only. Keep the selected live quality unchanged in normal playback.

### Quiet library after Back

Use a fresh guest and the [rolling stream](#repeating-a-live-memory-test). After the first 180 seconds, press Back instead of Home. Record the first card, media flags and PSS at 0.8, 1.9, 3.2, 4.5, 5.5, 6, 7, 8, 9 and 10 seconds. Stay on that card without input. At 11 seconds send Home, read the background at 7.8 seconds and relaunch after nine seconds. Confirm the same process and no player. In that guest, alternate HLS, 4K MP4, HLS and 4K MP4. Follow the [cast timing](#comparing-background-reclamation) with Back at 16 seconds. Check at 4.5 and 10 seconds after Back and use the same Home timing for each clip.

For the input check, play the room again for 24 seconds. Press Back, then Right near four seconds and Left near eight seconds. Verify each focus move, record the time from the key to the first changed bounds and check memory through 15.5 seconds. The cleanup should follow the **last** input by at least five quiet seconds. A change in PSS alone cannot identify a collection. Check cancellation during a pending release in the offline regression suite as well.

Compare the two library readings and background independently. A drop within a single visit includes the existing allocator trim. Measure against the previous player on identical media in both orders before assigning a benefit to the new policy. Keep memory instrumentation and concurrent builds out of the final comparison.

### Audio timing control

The generated `timing.mp4` keeps the 60 fps video bitstream from `flash.mp4` and adds a quiet 220 Hz tone between the two-second markers. Keep the original files for the memory comparison. To listen for continued sound after Pause, use the same test-only sender and port mapping. This shorter manual sequence uses whole seconds.

```sh
cast_fixture play /timing.mp4 wait 6 pause wait 2 status resume wait 6 status stop wait 2 status
```

For quantitative measurements, check that both video stream hashes agree and both tracks start at zero. Use a simulator-window-only audio meter. Keep the system volume unchanged. Record onset and final sample timestamps on the monotonic clock, discard audio buffers and use presentation times instead of callback arrival times. Account for any scaling in the captured signal.

Start the clip, pause 6.4 s after the Play acknowledgment, wait two seconds and resume. Repeat for four pauses. End the fifth interval with Stop. Check the paused frame number, advancing frame numbers while playing and the final transport state. For each interval, estimate the video origin from the median screenshot request midpoint minus the visible frame number divided by 60. Compare it with the nearest two-second markers. Report capture latency, audio timing relative to the sender acknowledgments and playback recovery. Neither the app's exact native pause time nor a physical panel or speaker response is available here.

### Isolate an oversized page

On an empty guest, launch Popular. Confirm the first card, open Live, check the landing page and open its own search. Search for CS2 and wait for the first result. Record the number of cards returned by the service separately from the number of images loaded. Count successful loads and errors per page, without collecting any image or media URL. The native automation tree can include a partially visible third row and omit controls below it.

For a short memory comparison, use the same live quality and two disabled overlays. Record the first pair of full polls, check pictures at five and seven seconds, then observe 24 seconds at one-second intervals. Take ten- and 15-second readings on Home. After 18 seconds, launch again. Verify the first pair of full polls, new motion, and the original search focus ten seconds after Back. Use a separate one-minute Home after a longer run for the release. Do not pool broadcasts as identical media.

**Check the captures before comparing pictures.** The simulator sometimes returned [a completely black capture on a static catalog](verification.md#home-from-the-catalog-before-playback). For moving test footage, reject a central sample with zero maximum luminance. Try up to five captures about 230 ms apart, record exclusions and report a missing pair if no valid capture arrives. A dark scene can also be intentional. Keep clock, flag and focus checks separate. Never count a black capture followed by a valid one as proof of motion.

For a navigation check, press Back again to return to Live. Start at the first card on the first row. Move down to the last row, then up in reverse order. Compare identities only in memory. Check that each new row of images loads by the time it is reached. Check the load counter again on the way back. The same cards should remain mounted. Repeat with a small page and a saved deeper focus.

### Separate downloads from the first media writes

Use a disposable diagnostic build. For the network-only control, construct Shaka's networking engine directly. Supply the same network configuration as the pinned player's defaults, including `minBytesForProgressEvents` of 16000 with both protocol overrides off. Count completed requests on the local origin. Verify zero media flags. Follow the [download schedule](verification.md#downloads-without-a-media-element) and use identical cleanup for each round.

For the full playback control, hold the first full fragment for 1.6 seconds as in the [stage comparison](#locating-retained-anonymous-pages). Take another snapshot on Home before releasing anything. Observe 24 seconds after the first hold and 12 after each later return. Measure six Home visits. Exclude the final confirmation play from stage totals. For each profile, check all 30 stage records against the allocator and map counters.

To identify when threads touch pages, read field 10 of [each thread's stat record](https://man7.org/linux/man-pages/man5/proc_pid_stat.5.html) in [the application's task directory](https://man7.org/linux/man-pages/man5/proc_pid_task.5.html). Keep the thread identity and start tick inside the diagnostic to detect reuse. Use short-lived ordinals and coarse role categories for counts. Include new threads and changes of at least eight minor faults. A smaller change can appear in the next interval. Short-lived threads can vanish between snapshots. Keep the initial values out of stage comparisons. Minor faults can come from several sources, including already cached files. They are neither allocation sizes nor ownership traces.

To isolate bytes entering the pipeline from the encoded sample size, take each low-rate test fragment and insert a valid top-level `free` box after `styp`, before the first `sidx`. Pad to the byte count of the corresponding high-rate fragment. Leave all following bytes intact. Check the actual lengths served and compare media checks, peak activity and retained pages. Use only the generated local stream for this test.

### Relate retained pages to the first SourceBuffer write

Work only in a disposable copy of the synthetic player. Keep the moving playlist and 1.6-second hold as above. A fragment can age out while its response is held. Record the actual length supplied to the source buffer separately from the first network response. For each source buffer, call its original bound `appendBuffer` exactly once per write with the unchanged argument.

Take two back-to-back readings before the synchronous call and one after it. Record process and calling-thread [minor page faults](https://man7.org/linux/man-pages/man2/getrusage.2.html), the sum of allocated arena bytes in use and direct allocator mapping bytes, the length and a monotonic clock. Keep initialization writes separate. Compare changes across the call to the consecutive pre-call interval. Other threads can allocate or release memory at the same time.

For the first write above 900,000 bytes in each opening, take two mapping snapshots before it and another immediately afterward. These are slower than the three readings around the call itself. Defer formatting output until after each group. Cross-check timestamp order and require complete map and arena records before drawing conclusions from per-heap detail. Incomplete detail can coexist with complete aggregate class totals.

For a repeat, keep the start of each heap mapping inside the native diagnostic and give it a stable ordinal for this process. Export only the ordinal and aggregate sizes. Do not use ordinals across process restarts or assume that an address identifies a particular live allocation. Group several numeric rows per message. Include the matching first `updateend`, steady playback, the Home callback, media detach, native deinitialization, the first trim, the post-release collection and trim, and the next active callback before React renders. Validate the [heap sizes and multiplicities](#locating-retained-anonymous-pages) separately at each step. A block may already be free while its page remains resident.

If the media flags fail to recover, keep the failed sequence in the results. Before pressing a new key, observe repeated picture samples and the presence of new requests. If the app still responds, check its playback statistics, return to the first card and reopen the same generated fixture separately. Never fold this manual retry into the automatic return count.

### Comparing cover cleanup in unmodified packages

Use a fresh simulator profile for each build. Check both SHA-256 sidecars before installing. Start as a guest, wait for Popular, open Live and search for CS2. Focus the first result and leave the room unopened. Record the visible grid geometry. This exercises real catalog loading. The number of results and individual covers can vary between profiles.

1. Check for zero media flags and an empty cast receiver. Wait 3.5 seconds. Reset the local [rolling playlist](#repeating-a-live-memory-test) to segment zero. Use the [simulator cast sender](../tools/simulator-cast.cjs) with `room 1 10000`. Serve the same generated eight-entry fMP4 window at the requested path on the first reverse route. Leave the app and its network configuration unmodified.
2. Poll from dispatch through second 24. Compare second 3 onward. Read the sender at seconds 4 and 22. Compare separate picture pairs at 5 / 7 and 15 / 17 seconds. At second 25 press Home for 16 seconds. Record the first background reading with no flags and memory at seconds 10 and 15.
3. Relaunch. At 2.5 seconds or later verify the same process, zero flags, empty transport with zero time and duration and the original card. Send a new cast for each visit. Repeat for three visits. Match the same visit index across builds in both build orders.
4. For sustained playback after the three visits, reset the moving playlist and cast once more. Verify playback at three seconds. Sample for 1,800 seconds. Read the sender every five minutes, compare one picture pair each minute and use every fifth poll for memory. Press Home for 60 seconds, check memory at 10 and 58 seconds, then confirm the receiver and card again.

These casts share the HLS media engine with live playback. They bypass the public room lookup, line and tier selection and live chat. A cast ends on Home. Only a room test exercises automatic live return.

### Comparing seek previews in unmodified packages

Start each comparison in a new simulator profile. Verify the AArch64 package and the absence of an existing installation. Start on Popular as a guest. Find the same public, five-minute DASH episode with a 10 × 10 JPEG preview sheet. Use normal seek mode. Repeat in the same process, reopening the episode from search each time. Saved playback positions mean the target can differ by a few seconds between runs.

1. After playback starts, sample memory and take two moving-picture samples two seconds apart. Press Right four times. Check that the last three keys move the preview about 30 seconds. Allow the image to load. Compare two samples of the same crop and record PSS. Press Back to dismiss. After 4.5 seconds, check that the player still has all three media flags. Use Up to verify that the current playback clock is behind the unconfirmed target. Close the menu, check motion again and press Back to the first card. After eight seconds press Home for 16 seconds. Sample at 10 and 15 seconds. Relaunch and check the card.
2. On the second play, open the preview the same way. Move Right 14 times, then Left 14 times. Leave room before the end of the episode for a 140-second move in each direction. Verify the time, the change of crop and its return. At 1920 × 1080 the test uses a central rectangle from (744, 586) to (1173, 813) inside the preview. Press Home with the preview open for 18 seconds. After relaunch, allow two seconds and confirm there are no active media flags. Check focus on the confirmation action. Press OK, time two consecutive full readings 250 ms apart, check 12 more one-second readings, then inspect the DASH clock and go Back to the grid.
3. On the third play, confirm the preview with OK. Check the clock against the target and repeat the first exit sequence. Use the main process throughout. Measure background PSS at 15 seconds and record time to zero flags separately. Do not add these three readings or treat them as independent sessions.

Keep only numerical comparisons. For normal playback, retry an entirely black central sample up to four more times. If none are usable, report the pair as unavailable. Use the media flags, player clock and later pictures as separate evidence. Static scenes and missing pictures cannot establish playback quality by themselves.

### Checking the same heap pages across returns

Use a temporary diagnostic build and [synthetic live source](#repeated-home-during-the-same-live-session). Keep all addresses and page state in the app. Export aggregate counts only. Do not use this timing or memory as a release benchmark.

1. Check [mincore](https://man7.org/linux/man-pages/man2/mincore.2.html) on a new, private 64-page test mapping. Require a 4 KiB page size and initially nonresident pages. Touch every other page of that test allocation, check every result and release only that allocation. For the actual heaps, query residency without touching page contents or changing mappings.
2. Use the [same secondary heap checks](#locating-retained-anonymous-pages). Pair aligned writable anonymous extents with the allocator's secondary protected sizes, including counts for equal sizes. Identify page positions by mapping start and page index within one process. For each position, retain a bit for each observation. A position can be freed, reused or mapped again between observations.
3. Take 12 snapshots per visit. Sample at the first media request, during the first large response hold, twice in succession just before the first large append, immediately after it, on its first updateend, at 5.2 s after the hold, at Home, after the synchronous release returns, after the first trim, after the post-unmount collection and trim, and on the next active callback before rendering. Use the previous visit's last snapshot as a thirteenth point. Keep the first visit separate because it lacks that baseline.
4. For every region compare the count of resident pages times 4 KiB with both PSS and private dirty. Exclude a region throughout an interval if any of its observations differ, including the previous return. Reconcile the remaining page counts against independent sums of PSS at each stage. For stage attribution exclude a visit if a timestamp is missing, a read fails, or the allocator and map sizes or multiplicities differ at any stage. Report the excluded visits and the share of secondary PSS still covered.
5. Count positions present on the new return and absent on the previous one. Record both the first observed appearance and the last transition to resident. Separately count positions lost between returns. The difference must equal the change in the retained subset. Summing new positions alone over multiple visits overstates net growth.
6. Estimate the interior of the free block at the end of each secondary heap only when the allocator reports one subheap and its total equals the current heap size. See [the glibc 2.35 heap layout](https://github.com/bminor/glibc/blob/glibc-2.35/malloc/arena.c#L595-L663) and [the XML accounting](https://github.com/bminor/glibc/blob/glibc-2.35/malloc/malloc.c#L5285-L5401). Use exact bytes. From the total free size subtract all listed blocks, including the unsorted bin. Subtract the remainder from current size for the estimated start. Skip one further page and round the start up. End at current size, rounded down. If several heaps match an extent size, use only the intersection of their candidate interiors.

Results are conditional on the allocator layout and sequential measurements. An overlapping resident page is not a measured saving. Do not apply discard calls to allocator-owned pages. Confirm any change separately with the [ordinary packages](#comparing-cover-cleanup-in-unmodified-packages).

### Compare the viewer and full profiles

Use a fresh Apple Silicon simulator per package and keep Docker builds outside the measurement window. Never point these tests at a physical device. See [the local comparison](verification.md#viewer-profile-and-web-quality) for revisions, guest failures and measurements.

**Private controls.** Use separate archived copies with a test-only Popular page of six identically labelled, numbered rooms, no cover images and no user account. Restrict playback for these test rooms to the [rolling HLS source](#repeating-a-live-memory-test) over the simulator's two reverse forwards. Supply two synthetic quality IDs in the same response and skip the public room state check. The six test cards keep identical geometry. Reset the playlist before first playback and only after media has stopped on Home. Never ship a fixture package. Test the public endpoints with a separately built unmodified package.

1. Wait for all six cards and the first focused card on the same tree. Check for the expected cast control. Sample idle PSS. Press OK and wait for two consecutive foreground readings with audio, video and media playback flags. Record elapsed time to the first reading. These flags can precede a visible frame.
2. Start the first visit with Up, Right and OK. Check the source's two tier labels and the expected chat and danmaku controls. Return with Back twice. Allow four seconds after startup, then sample 60 seconds on the first visit and 12 on each of six warm returns. Check central picture motion at seconds 3 and 5, then 33 and 35 on the long visit. Reject black captures. In follow-up runs also compare seconds 9 and 11.
3. After each of the first six visits send Home. Measure foreground and media flags at 0.4, 0.85, 1.3, 1.9, 2.55, 3.8, 5.9, 7.8 and 10 seconds. On visit six add 15, 25, 35, 45, 55 and 58 seconds. Record playlist, initialization and segment counts on each origin. Keep any extra requests or partial flags in the report. Launch the singleton at 11 seconds, or 60 seconds after the sixth Home. Confirm the instance is unchanged and live playback returns without pressing OK.
4. Check the menu again on the last return. Press Back and verify the original card, foreground state and absence of playback flags ten seconds later. For twelve Home cycles repeat the six-visit pattern in the same process with 12-second warm visits and a menu check at the midpoint. Use decimal MB for the goal and keep PSS separate from USS.
5. On the unmodified package, use guest Live search for CS2. Compare offered qualities, actual stream, progress and remote response. Check the same paths for a guest video, including a quality change and confirmation after Home. Record the ending condition if a room stops or the service withholds tracks. Keep URLs, titles, identifiers and captures out of the repository.

**Switching comparison.** In a fresh viewer guest, point a private room at the same rolling playlist. Advertise two tier IDs. Auto and the first choice should both return the first ID, while the second choice returns the other ID. Surface the menu from a real remote event, check the selected and current labels, and alternate the first choice with Auto three times. After each OK, sample the resource manager four times per second for eight seconds. Compare a center crop at seconds five and seven. Check for a new startup in the event log and count initialization segment requests at the server. Keep the playlist clock running until Home and the last memory reading. Repeat on another guest with the second choice and Auto to check that genuine ID changes still trigger new playback. The fixture shares encoded media for both IDs. Use public video to validate a real resolution change.

**Guest playback.** Start a fixed window after the last quality choice. Take a resource sample each second and compare frame crops at seconds three and five of every minute. Separate startup from later stalls. After Home sample through +58 seconds and relaunch at +60. For live streams check the first 15 seconds and two more picture pairs. For on-demand video wait at least three seconds, confirm no playback flags and press OK to resume. Check the clock, current tier and focus after Back. Do not save screen images, names, room IDs, credentials or signed URLs in the results.

**Short gaps.** Use the same private viewer fixture in two fresh guests. Both receive one rolling HLS stream. Begin the measurement on the first stable foreground sample pair. Keep manifests and initialization segments available. In one run delay only local media segment responses requested during seconds 30–40, 70–80 and 110–120 until the end of the corresponding interval. In the other run use no delays. Sample once per second through second 149. Compare PSS and USS medians in the 20-second windows starting at 10, 50, 90 and 130 s. Verify motion at seconds 17 and 19 of each 40-second cycle. Count initialization requests, record incomplete flags and measure through Home +58 s. These are test-server delays. Never pause a system network service or throttle unrelated traffic.

**Video exit.** From a fresh guest select the same popular video three times, sampling the changing picture and sending Back. At offsets 0.12, 0.4, 0.85, 1.3, 1.8, 2.6, 3.8, 5, 7.5 and 10 s check whether the media flags have cleared, the process is still in the foreground and the original card is focused at the end. Record the read completion time. The host's event dispatch and the guest command round trip are included in navigation measurements.

**Same nominal viewing time.** For the continuous control use the same first 12 windows as the repeat test. Wait four seconds before each sample window, exercise the same menus on windows one and seven and keep the decoder running across windows. Keep the playlist advancing. Sample for 60 s in window one and 12 s in each of the next eleven windows. Collect the same 25 picture pairs. Press Home only after window twelve, then measure through +58 s. Compare requests, starting footprint, final PSS and last-minus-start PSS. Startup time, cumulative bytes and wall time can differ.

## Isolating repeated live exits

Use [the local media origins](#two-live-origins) with the viewer and a new AArch64 guest per treatment. Record the source revision and verify the package digest. The fixture and probes belong only in separate disposable archives. Keep the device list, Appium session, logs, package and media addresses private. Do not replace an installation. Stop and remove only that guest at the end of each run.

1. Substitute six local room cards on the first page. Resolve those rooms to the rolling 1080p60 AVC/AAC fixture with HLS fMP4 quality 10000, a lower tier and two loopback origins. Retain the regular player and quality selection. Reset the playlist clock and counters before each visit. Store counts, response sizes, fragment indices and timing. Check for incomplete transfers.
2. Press Select. For actual playback take the first of two consecutive foreground samples with audio, video and media playback set. Wait another four seconds, then sample once per second for 12 seconds. For each 12-second window compare luma at seconds three and five and reject black captures. Keep the same app instance. After Back, check state, flags, PSS, USS, swap and DRM through ten seconds. Check focus on the original card. Allow eleven seconds from Back before Select. After the last Back, send Home and sample through 58 seconds. This separates leaving the room from suspending the process. Test Home directly from live playback separately with automatic singleton returns.
3. For controlled stages, use the same player, card, surface and library release. In the disposable adapter create a fresh Shaka networking engine for each visit. Download initialization at time zero, then fragments 3, 5, 6 and 7 at nominal 80 ms intervals. Start 8 through 15 at 1.1 s intervals from zero. Wait for each completed response before continuing. In the full append controls, omit fragment 3 from writes, await updateend on every append and use one AVC/AAC SourceBuffer. In the play group only, start at the initial buffered position after fragment 5 and call play. Before network teardown, abort outstanding writes and detach the source. Compare the same bytes and completed operations. Use eight one-second samples per visit, allowing 780 ms in place of waiting for media flags in the non-playing controls.
4. Record numeric values in the diagnostic copy at initialization, steady playback, release and after allocator cleanup. Count created buffers, submitted bytes and updateend events. Check the source state and list length at the native completion callback. For cleanup variants time the synchronous work separately from waiting for the asynchronous callback. Keep the normal Home path unchanged outside disposable comparisons. Verify that new playback and a second Back still work.
5. Read anonymous and private dirty memory and the file, anonymous and shared components of PSS from the process itself. Count descriptors in `/proc/self/fd`, excluding the directory used for enumeration. Group memory-backed descriptors by known shared memory, memfd, DMA buffer and ashmem names. Check for unreadable entries and sum positive file sizes separately. Discard names immediately. Counts can include aliases and file sizes are logical lengths. They are not unique allocations or resident memory. Compare against the process's own idle counts. Read `mallinfo2` in-use arena bytes and direct mappings separately. Record the last available trim per visit and distinguish after-Back snapshots from a later Home callback.
6. Treat native log event counts as lower bounds. For example, the start of a stream can produce a warning about possible stalls on discontinuities. It does not on its own show an interrupted presentation. Check clock movement, transfers, rendering and media flags, and keep failed playback runs visible. Collect only numeric counters for analysis. One second of full media flags does not verify audible output or the decoded frame rate.

For the [equal-transfer test](verification.md#same-bytes-on-one-or-six-players), repeat the 13-request sequence six times. Use 22 seconds of media per pass. On the continuous path set timestamp offsets of 0, 22, 44, 66, 88 and 110 seconds on the same buffer. Start passes 2–6 at the corresponding offset minus 3.2 seconds. Call play and set the initial position only once. On the separate path start a new player from the same card each time. In both paths, after appending fragments 8–15, retain at least four seconds behind playback when removing older data on two-second boundaries. Compare the append counts and byte totals, independently of the number of range removals. Use 119 one-second samples on the continuous path and 16 per visit on the separate path, with four seconds to settle after each start.

See [the measurements](verification.md#repeated-live-exits) for the controls and exclusions. Back leaves the app in the foreground. Only rows marked Home measure background PSS. Report decimal MB from the simulator KiB values using a factor of 0.001024.

For a controlled comparison of the two application revisions, keep the local room cards but leave out the app counters and experimental cleanup options. Alternate order across four new guests, first baseline, then candidate twice and finally baseline. Keep the same card for all 12 visits. Use the Back and Home schedule in step 2. Compare Home PSS and the change in foreground PSS between Back 1 and 12 separately. Report both runs and the pair mean. Compare request counts, transferred bytes and the first fragment indices. The available playlist window may advance during startup. A difference in transfers alone cannot establish a change in retention.

For direct Home, use a separate guest for each revision and replace each Back with Home. Resume the existing singleton after eleven seconds, except after visits six and twelve. On those visits collect readings through 58 seconds and resume after 60. After the twelfth resume take one more window, press Back and check for the original card. Keep this last check separate from the 12 timed visits. Measure first entry separately from subsequent launches.

For rapid remote input, press Back after observing a second changing frame. Test Back alone and Back followed by Right at nominal gaps of 0, 30, 80, 120, 200 and 350 ms after the Back command finishes. Record the first time the expected card is visible in the focus tree and recheck at two seconds. Allow up to another 1.2 seconds for a missing tree. Require card one for Back alone and card two for Back then Right. Check that the media flags have cleared, restore card one and repeat in the same process. These timings include the automation transport and UI reads.

### Minimal live player comparison

Use a fresh viewer archive and the [same rolling stream](#isolating-repeated-live-exits). Keep one package for all paths in a comparison. Choose the path once at launch using a private loopback response. Start each run on an empty simulator. Leave the normal application imports, lifecycle, five-second quiet cleanup and background handling in place. The number of active components changes between paths. This does not measure the savings from deleting modules at build time.

| Entry screen | Player | Question |
| --- | --- | --- |
| Six cards with fixture images | Ordinary viewer | How much does loading artwork change the result? |
| Six cards without images | Ordinary viewer | What remains without decoded covers? |
| One focused button | Ordinary viewer | How much does rebuilding the library cost? |
| One focused button | Surface, `PlaybackVideo`, `MediaLifetime` and `attachAdaptive` | Does the rise persist without the player menus, statistics and recovery monitor? |
| One focused button | Same surface and lifetime with a single multiplexed SourceBuffer | Does the rise persist without Shaka and the live manifest loop? |

For the last path, attach a fresh MediaSource through a blob URL. Wait for `sourceopen`, then append the same initialization data and AVC/AAC fragments 5–15. Wait for each `updateend`. After the first media write, set the position to the start of the buffered range and play. Supply fragments 5–7 immediately and 8–15 at two-second intervals. Stop requests and timers on Back, revoke the URL and let the lifetime owner deinitialize the video. This control uses known segment names, timestamps and codecs. It cannot follow a real broadcast or recover from a changed playlist.

1. Take seven idle samples two seconds apart. For each visit, use the two-sample readiness and 12-second window above. Compare a pair of center crops in memory. Save numeric brightness and change only. Count completed initialization and media responses separately from playlist and cover requests. Compare indices and bytes for each visit.
2. Sample from the Back command through ten seconds. Check the original button or card, the same app instance and zero media flags. Leave eleven seconds between Back and the next command. Record missing focus separately from wrong focus. When the tree omits the focused item, compare the expected control with its own calibrated, highlighted crop. Require at least 92% of the original highlight pixels and a mean absolute luma difference of at most two on a 0–255 scale. Never override an explicit mismatch. Allow a bounded retry of the observer without injecting keys. Keep failed visits and exclude incomplete runs from paired totals.
3. After the last return, send Home. Record foreground state, media flags, PSS and USS near 2, 10, 30 and 58 seconds. Reopen the singleton and verify focus and instance continuity. Report both growth from the first to last Back and absolute PSS at Home. Compare with 150,000,000 bytes before rounding.
4. Keep probes and external-only comparisons separate. Use the [secondary heap checks](#checking-the-same-heap-pages-across-returns) to distinguish memory in use from resident pages that overlap estimated free space. Never discard pages based on a mapping estimate. Recheck a candidate in the ordinary viewer, including [rapid switching](#switching-before-the-library-has-been-idle-for-five-seconds) and [public CS2 playback](#reopening-a-public-cs2-room), before attributing a benefit to users.

For the [six-way comparison](verification.md#same-package-minimal-player-results), run the single-buffer path twice. Use a fresh XMLHttpRequest with `responseType = 'arraybuffer'` for each download in the first guest. Use `fetch` with `response.arrayBuffer()` in the second. Append complete fragments and abort outstanding requests on Back in both. The cover guest uses six distinct 480 × 268 JPEGs with a one-hour HTTP cache lifetime. Check the first six cover responses and subsequent requests separately.

### Checking native cleanup costs

In a private diagnostic archive only, keep the normal idle timer and promise for media teardown. After the existing trim and collection, [sample the allocator](verification.md#cost-of-holding-temporary-allocations) before the extra work, while all participants hold their allocations, after the first frees, after the first trim, after joining and trimming, and 1.8 seconds later. Pause the participants during each synchronous sample. Use only the allocator's own calls on live, owned blocks. Never advise, change permissions on or discard a page based on the heap estimates.

1. Compare in-use bytes plus direct mappings, anonymous PSS, file PSS, thread count, virtual size, RSS high-water mark and the change in estimated resident free ends. Check the summed mapping PSS against the rollup at the same stage. Keep the largest observed increase separate from the time series of playback peaks.
2. Verify the creation count, timeout and error counts, joins and the final thread count. Export only numeric aggregates to a private loopback receiver after the last background observation. The snapshots themselves change timing.
3. Repeat promising treatments without synchronous snapshots. Balance the order across fresh guests and report baseline, growth and absolute Home PSS. Avoid adding per-visit savings together. Confirm all playback, motion, input, release and warm-return checks before considering an app change.

### Separating audio and video costs

Keep all experiments on the private local origins. Use the same synthetic source and compressed access units as in [the staged controls](#isolating-repeated-live-exits). Concatenate the initialization segment and fragments 5–15. Remux three inputs with FFmpeg stream copy, retaining both tracks, video alone and audio alone. Use a fragmented MP4 with an empty movie header, default-base-is-moof and fragmentation at video keyframes. Use a fragment duration of 2,000,000 microseconds on audio alone. Keep the initialization boxes and the eleven media fragments. Omit the final random-access index. Check each retained track against the input using the ordered packet hashes from `ffprobe -show_packets -show_data_hash sha256`. Require 1,320 AVC packets and 1,031 AAC packets where applicable. Match the SourceBuffer MIME type to the selected tracks.

For each variant start a new guest. Send the same initialization and fragment schedule, omitting the original metadata-only request but leaving its time slot empty. Use the same surface, networking engine and six separate players. Check request indices, lengths, HTTP status, append bytes, completions, media flags and the last state of the buffer list. Record the audio, video and media flags separately. Check movement only on inputs with video. Compare the media clock at about 3.6 and 10.2 seconds and report missing flags even if the clock advanced. Frame counters can include queued work. Use them only as activity indicators.

For Home order controls, start with the regular HLS path. Record the time at entry to the synchronous release callback and after returning from native shutdown. Compare clearing the surface before pausing, between pause and reset, or after resetting the source. Keep the surface clear before native deinitialization. Confirm successful shutdown against process state and media flags. A successful return alone does not show that every flag cleared. Repeat a promising order in a separate guest with all 12 visits using the same treatment.

### Inspecting the first live position

In a disposable viewer copy, observe assignments to the media element's `currentTime` setter. Forward every assignment to the SDK. Record elapsed time from element creation, time before each assignment, intended position, readiness, whether a seek was pending, setter duration and the time immediately afterwards. Count seeking, seeked and playing events separately. Save a numeric snapshot after startup and again at shutdown. Prefer the final count. Avoid logging in the setter itself.

Use six separate entries to the same local room with eight timed samples per visit. In the follow-up copy also read the first interval from the element and SourceBuffer before the first assignment and note whether the buffer is updating. Record the requested time and interval starts to the nearest microsecond. Compare the eventual target, event counts, full playback readings, picture changes and fragment counts. A correction to the first range is useful only when the position falls just short. Preserve positioning when a real gap, recovery or explicit start requires it. Repeat the [twelve-visit comparison](verification.md#twelve-live-exits-with-back) without the diagnostics before estimating memory effects.

### Separating startup work from the surface binding

In a disposable copy of the paused control, make the decision to skip `setSurfaceHandle` before initializing each element. Keep the surface component mounted, the original timestamps, identical bytes, one initial seek, two clock samples and no call to play. Repeat with the ordinary binding. Count attempts separately from calls forwarded to the SDK. Check for a stationary clock, changes in frame counters, open descriptors and remaining ranges. The SDK may allocate internal output buffers even without a surface supplied by the application.

For a separate playback test, use the remuxed two-track stream that begins near zero. Run once with explicit positioning at the first buffered time and once without it, then reverse the order. Check flags, picture changes and clock advancement with the same append schedule. Compare initial idle PSS and file PSS as well as anonymous growth. Test the no-seek path against a stream whose media starts well after zero before considering any change to real playback. Treat a stationary clock or missing playback state as a failure even if all bytes arrived.

### Alternating live rooms

Use two separate cards with different local room IDs backed by the same rolling media. Begin with card one. Require its focus after Back, move one card to the right, open that card and verify its focus on return. Move back to the left and repeat until 36 total visits. Use the twelve-Back timing above for each visit. Only press Home after the last Back. Compare the first, second and third blocks of twelve and record any intermediate decreases. The extended series tests growth within the observed window.

For a separate diagnostic package, save only weak references to each element, MediaSource, SourceBuffer and adaptive player. Count the references created and those that can still be dereferenced about 6.4 s after element creation and 250 ms after the quiet-library cleanup. Read the same numeric allocator and descriptor counters at both points. Keep weak targets local to the sampling callback. Count position assignments before the first playing event. Check that the active sample can identify all four wrappers. A missing or incomplete record cannot establish cleanup. Repeat without the probe, comparing the same content, focus, states and frame checks.

### Switching before the library has been idle for five seconds

Use a separate guest and the two local cards above. Start from the first card. Wait for two consecutive readings with all three media flags and allow three seconds to settle from the first reading. Sample for eight seconds, checking the picture at seconds 3 and 5. Press Back and read the foreground state and main-process PSS at 0.4, 0.85, 1.3, 1.9 and 2.55 seconds. Confirm the original card. At three seconds move to the adjacent card, confirm its focus and press OK. Alternate direction on each visit. After the last Back press Home at three seconds and continue sampling until 58 seconds.

Record the actual time between Back and each new entry or Home. Keep the interval under five seconds. Check for missed remote events, wrong cards, pending playback flags, missing fragments, playback errors and black images. Compare PSS while playing, at 2.55 s on the library and after Home separately. Repeat both orders. Also run the longer idle control and the immediate Back and Right sequence before changing cleanup timing.

For a two-second timer, also test Right at 1,840, 1,940, 2,000, 2,060, 2,120, 2,180, 2,250 and 2,450 ms from issuing Back. Reverse the order for a second set. Check motion before Back. Require the first card and then the second card, recording the elapsed time from issuing Right to observing the second card. At 3.55 seconds after Back check again. If the tree is empty, query it again until 4.6 seconds. A blank tree alone cannot establish a lost key. Preserve the count of rechecks. Do not interpret end-to-end polling time as pure input or frame latency.

If the process entry disappears, mark that visit incomplete. Keep the last successful readings, individual media flags and any observed cleanup or audio errors. Check the app's running status and repeat the instance count on the same simulator before stopping the guest. Do not count a missing process as zero PSS, or a new instance as the continuation of the old one. Repeat on a fresh guest.

### Five minutes idle after twenty room visits

Use the two cards and content from the [alternating room run](#alternating-live-rooms). Observe the catalog every five seconds for 30 seconds including both endpoints. Use its median as the idle reference. Switch between the two rooms twenty times as above. Keep every twelve-second playback window, picture check, delivery count, focus check and ten-second exit reading.

After the last Back, let the library sit untouched for five minutes. Sample every five seconds from 15 through 300 s. Check the second card, press Home and repeat the usual background sample through 58 s. Continue every five seconds from 60 through 300 s. Compare the last twelve readings at each location with the original idle median. Check whether the same instance survived, warm-launch it, require the second card and play that room once more. Check for motion and all playback flags, then Back and focus. Exclude the confirmation play from the twenty visits. Compare an earlier build with the candidate in both orders.

### Delayed live fragments

Use the same local rolling 1080p60 video with two-second fragments. Delay each media GET on both lines by 700, 1,450, 2,180, 2,180, 1,450 and 700 ms on successive visits. Leave the manifest and initialization requests alone. Apply the delay independently to concurrent requests. Record each successful fragment's index and request arrival time relative to the first tier request. Count incomplete transfers separately. These delays simulate long response waits. They impose no bandwidth cap.

Start each visit from the same card. Record the first of two consecutive samples with all playback flags. Beginning one second later, sample the individual audio, video and media flags once a second for 24 seconds. Capture a picture every two seconds starting at the first sample. Compare adjacent captures. Press Back 25 seconds after readiness, check that focus returns and the flags clear, and allow a total of 11 seconds before the next action. After the last Back press Home and record PSS and USS through 58 seconds. Use a fresh guest per package. Keep the same stream, quality and sequence. Record every incomplete sample even if the picture changed.

### Reopening a public CS2 room

Use ordinary AArch64 viewer packages on separate empty guests. Navigate from Popular through Live, Categories and Online games to CS2. Check the category header and live badge. For cross-build comparisons match both visible card fields locally. Exclude ambiguous matches. Keep the text, images, identifiers and any matching token out of the reports. Record seven pre-playback library readings spaced five seconds apart.

For a continuous test, wait for two consecutive complete media states. Allow three seconds to settle from the first of the two. Take 1,800 one-second samples and check a central picture pair at seconds 23 and 25 of every minute. Press Home from live, measure for 58 seconds and reopen the same instance. Check for automatic playback, motion and all three flags for another 24 seconds, then press Back and check focus. Keep the actual elapsed time for each sample.

For repeat visits, use a fresh guest. Wait four seconds from readiness, sample for twelve seconds, and check motion at seconds 3 and 5. Open the main playback menu with Up and check the displayed format and quality without selecting a new tier. Close the menu first. Press Back to leave the room and check playback flags and focus on the original card through ten seconds. Allow eleven seconds from leaving the room to the next action. After the final Back, press Home and sample through 58 seconds. Reopen the app and check the same library card. Record interruptions, unmatched cards, missing quality fields and partial runs separately. Public stream bytes and network conditions can vary even when both card fields match.

### Measuring viewer cleanup after public playback

In a disposable viewer archive only, repeat the [public room visits](#reopening-a-public-cs2-room). Use a fresh simulator for every setting, including the published release. Record the launch card for in-memory matching and keep its text out of the report. Open the same tier and verify the same card before each visit and after Back. Distinguish resource manager state from visible motion. If the tree temporarily omits focus, compare the same card crop with an initially visible highlight. Require at least 92% of the original highlighted border pixels and no more than two levels of mean luminance error. Reject a visibly different focused card. Recheck automation after a missing tree and record any additional waiting time.

To compare the native path with the [controlled player](#minimal-live-player-comparison), add anonymous, in-process counters only to the private archive. Capture before opening, after the quiet wait, after ordinary trim, after collection and its trim, on return from the extra work and after 1.8 seconds. Keep the counter overhead outside the timed native method. Capture at the Home callback, after its initial trim and before rendering at the next foreground callback. Compare the last reading with the external Home +58 s sample. Send only numeric observations to a host loopback receiver after the background series. The collector must reject unknown fields, unexpected stage order, partial exports and samples from a new process.

For diagnostic trials at different alignments, use separate snapshots before allocating, while the blocks are held, after requesting a trim and after joining and trimming. Record direct mapping count and size, virtual size, arena space, PSS, peak RSS, live threads, worker failures and elapsed time. Test progressively smaller alignment and separate increases in concurrency. A repeated trial in one process measures additional headroom after earlier trials. Rebuild and run each proposed configuration independently before evaluating it. Keep all probes, test selectors, temporary origins, host ports, mapping exports and extra return-time passes out of normal builds.

### Direction keys near the viewer live timer

Compare the five-second live timer with the 2.3 s viewer timer on the two [rapid switching cards](#switching-before-the-library-has-been-idle-for-five-seconds). Check the two cards first and calibrate an initial visual reference for each. In one blank guest, issue Right or Left after 2,140, 2,220, 2,280, 2,300, 2,320, 2,380, 2,460 and 2,750 ms from sending Back. Alternate direction on every visit. Reverse the delay order and repeat so each offset sees both directions. Use the rapid playback checks and send each direction once. Record actual key timing, first observed target, a separate stable check from Back +3.55 s and the next OK. Recheck a missing tree up to +4.6 s. Include additional observer delay when reporting the time to find the new card. PSS peaks here represent an input test. The [short switching comparison](#switching-before-the-library-has-been-idle-for-five-seconds) still uses a consistent pause followed by a final Home observation.

### Returning after live file release

Use a clean viewer archive. Match the public CS2 card as above. Run twelve live visits with the original twelve-second sample window. Record the menu tier, Back +10 s, Home +1.9, +10, +30 and +58 s. Wait for two consecutive complete states to count a start. Keep a failed or recovered reading in its original window. Reopen the same process, check the card and launch it twice more. For each additional play, allow four seconds to settle, then take 24 one-second observations, a picture pair and a menu check. Back should clear the media flags and restore the same card. Keep live API variability separate from fixed-input results.

For the fixed-input comparison use the same generated covers and segment bytes. In the control only, make the viewer-live condition return false at both cleanup decisions so the wait becomes five seconds, ordinary trimming remains and no file request runs. Use separate guests and reverse the order. Measure active peaks, first and last Back, Home, warm starts, return focus, media flags, motion, fragment count and bytes. Test rapid switching and longer alternating series separately. For direct Home cycles, leave while playing, check for zero background media flags and reactivate without pressing OK. Keep the same process. After the last automatic start press Back and verify focus.

The viewer checks its own mapping metadata once per eligible background transition. The [Linux wrapper tests](../tools/file-pages.test.cpp) supply simulated metadata, file identities, permissions and page advice. Keep the tests separate from the [in-process diagnostic comparison](verification.md#asking-the-kernel-to-reclaim-cold-media-pages). The public playback checks use external memory observations only. File PSS can rise again when playback resumes.
