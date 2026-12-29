# Verification

Read the current Git status and this log before resuming work. Each checkpoint is a local commit. Run the same tests before changing the next module. Record failures and skipped checks separately from passes.

## A · JavaScript 0.8.7

- 2026-12-28, Apple Silicon macOS. Empty workspace, upstream `425a121da69a6955fbab64af98539f4f77e86770`, MIT. Original lock SHA-256 `37d515c6c7b279eede4b2cac1c28a58ddde4a6c1fb8db0ab7b24ccf68ff5187e`. Original identity `com.iori.bilibilitv`. The unmodified commit is the reference for A.
- Node 24.24.0. Before installing dependencies the cast suite could not load xmldom. After `npm ci --no-audit --no-fund`, `npm test` passed 13/13 (cast 2, language 2, comments 4, quality 5). Zero skips.
- Original `npm run build -- --build-number 5 --build-version 0.8.7` generated notices, then stopped in Metro on the missing Amazon TextDecoder polyfill. The installed Vega compatibility tables omit the RN-83 suffix for W3C Media and AsyncStorage. No package from this attempt.
- Added only test dependencies and build preparation. `npm run test:client` passed 6/6 on the host. `sh docker/check.sh` passed the same 13 + 6 on Node 22. Synthetic QR expiry and login, separate account and part progress, return focus, DASH choice, cast release and canceled live retry. React 19 reports a test renderer deprecation warning.
- Amazon Shaka 4.16.13-r1.2 archive verified against the upstream digest. SDK build in progress. Next run the same checks after each strict TypeScript batch. Device and package evidence pending.

## B · TypeScript migration

1. Strict checks enabled. Migrated language, navigation, quality and comment scheduling. Node loads production TS via the same Babel test hook as A. Both test suites passed 13 + 6 on Node 24. Next migrate requests, storage and cast.

2. Migrated API, storage, catalog, cast protocol and adapted upstream modules. The app has zero strict diagnostics. The pinned Vega declarations conflict with Node and DOM globals and include Flow syntax. The type gate runs tsc --noEmit with all checks enabled and matches known dependency diagnostics by exact location and message in tools/vendor-types.txt. Raw tsc exits nonzero. Host 13 + 6 passed. Next migrate media and UI.

3. Migrated media, hooks, UI and entry. No project-owned business JS remains. index.js imports App.tsx. JS exceptions are test files, build configs and the original dictionaries. Node 24 type gate passes with 44 expected third-party diagnostics, Prettier clean, 13 + 6 passed. SDK 2.0.15159 with Node 22.24.0, Python 3.10.12, Temurin 21.0.13 and verified Amazon Shaka 4.16.13-r1.2 built the original ARMv7 package with native ABI validation. Two upstream compatibility table warnings remain. Next verify package contents and implement independent identity and foreground handling.

A and B ARMv7 Release packages passed VPT third-party and ABI checks. A build 5 SHA-256 46cdc5338dab71f06db971814a6ac6576712c22e024a54bb9d362dd6b4d631fe. B build 6 SHA-256 cc8bd6632ff1a130b0c3829b87d8839db381f50445ce062fc3ecede6207db57f. B uses the original identity. Both release bundles use the same SDK and player. Docker Node 22 checks passed 13 + 6. No device results.

## C · Independent app

- Package com.yichuanhuang.bilibilivega, version 1.0.0. New installs default to Chinese. Kepler app state controls playback and receiver lifetime. The new startup test exposed an App.tsx/app.json case-insensitive resolution collision on macOS. Renamed the entry to Root.tsx. Host 13 + 7 passed. A and B use the upstream package ID for comparison only. Next implement live recovery.

- C1. Compared NeoBV v0.5.3 and bili-webos v2.9.0 playback and recovery behaviors. Added live search, area and following paths, host rotation, bounded retry, temporary downgrade, stability checks and recovery. Host 13 + 9 passed. SDK rewrites module entries in the manifest. Updated the verifier to check module sets and the exact generated dependencies. Next verify the new package and complete catalog and account behavior.

- C2. Added category search, region and creator sorting, stable card and scroll restoration, long-press handling, logout invalidation, scoped progress and opt-in history heartbeat. Host 13 + 11 passed. Package verification now includes meta-info/build-info.json in the SDK digest table. Next complete remote controls and overlays.

- C3. Added optional quick seek, held-speed restoration, remote preview and cancel, on-demand controls, comments and replies, creator navigation and DASH audio selection. Host 13 + 13 passed. SDK stub flags mark files retained in a stub package. All actual bytes are checked against the digest regardless of the flag. Next complete subtitle, comment and cast paths.

- C4. Added independent chat sidebar, subtitle pair, opacity, duplicate merging, optional segment lookup and cast session ownership. The community primary bsb.prts.cc returned HTTP 200 and an empty array for a synthetic BV/CID. No real account or video identifiers were sent. Host 13 + 16 passed. Next verify stress and resource limits.

## Offline and device checks

- C4 build 8 passed VPT, native ABI, Hermes, license and all 14 entry checks. ARMv7 SHA-256 e24b923deb174b0a061cc326699c7f0b2005f34ddc56ba2f208f4afe051fb562. Negative checks rejected wrong target and version. No TV connected according to host Vega CLI 2.0.15159.
- npm run test:soak passed six tests including 20 simulated exits, stale socket and receiver teardown, 54,000 synthetic messages across 30 virtual minutes and memory aggregation. These are offline results. Next compare scheduler work, validate the final packages and try the virtual device.

## Optimization and package verification

- Host overlay replay with a 40-second virtual clock and two distinct comments used 440 callbacks before the change and 309 after it, with no timer left after unmount. The scheduler now waits for the next visible comment and stops when a VOD window is exhausted. This is a callback count, not device memory or frame timing. Progressive MP4 queues now have explicit segment and byte limits and release listeners on exit. Host 13 + 16 + 6 passed.
- Rust decision pending physical device validation. Retain TypeScript and C++ for this release. No D trial without a measured hotspot. Next verify both targets, test the simulator and publish the reviewed sources.

### Running measurements

Create the ignored `.measure-memory` marker only for an explicit host sampling run. With a local observer and JSON config use `node tools/memory-sample.cjs config.json samples.json`. The observer must print one JSON object per call with `processes`, `visibility`, `quality`, `fps`, `playback` and optional `events`. It must use anonymous role names. Keep the marker, observer, raw captures and local config outside commits. The app has no sampling timer in release mode.

The input for `node tools/compare-memory.cjs baseline.json candidate.json` has version 1, a revision, unit (KiB, bytes or MiB), roles, environment and samples. The config uses the same metadata plus observer path, count and phase. Sample time is monotonic milliseconds. Use `warm`, `play` and `exit` phases. Keep the output files local. See [the synthetic fixture](../tools/memory.test.cjs) for the schema.

Every 5 seconds record all app processes. Use PSS, Swap PSS and graphics DRM once per process for the foreground total. RSS stays separate. Missing components yield null. Record actual fps, quality and visibility. Separate incompatible runs. Each report includes sample counts, gaps, median, nearest-rank P95, maximum and residual against the final minute of the warm home screen. For first frame, rebuffering and remote latency use independent events in milliseconds. Test cold launch, five-minute idle, page navigation, 1080p60 VOD, available 4K, a 30-minute match, 20 exits, casting and app switching. Use repeated comparable conditions before judging any improvement.

### Release candidate

Application snapshot `ff1c8da`, version 1.0.0 build 9. ARMv7 SHA-256 `8204c6ce45a5f20624998bce4a7cbcab6301f354cc51b8425f18e1465850e256`. VPT, native ABI, manifest, bytecode, licenses and 14 digest entries passed. The public repository contains source only. The local SDK reported no paired TV. Physical playback, memory, upgrades, codec capability, network recovery, remote latency and account service interoperability still need device evidence.

- AArch64 build 9 SHA-256 `d41199ab56a7130bfcaa7d5cd42735710d5e186f05c57bf2b8b9bbff497a7c1a`. Same verification as ARMv7. Host SDK 2.0.15159 started a separate virtual device. The package installed successfully. The CLI reported the main component running after launch and again ten seconds after a second launch. Existing installation retained. This was a launch check only.
- Final host and Docker checks passed 13 original, 16 behavioral and 6 stress/statistics cases. An initial Docker run encountered a stale Settings.js path. The check uses a fresh source copy to avoid mount-cache artifacts. The 44 known dependency diagnostics and two SDK compatibility warnings remain recorded. CI runs the same check on pushes.
- The public branch preserves upstream history and the development trees with GitHub noreply authorship for the new commits. To resume, inspect the current branch, run the checks and compare the installed package ID before any device operation. Next collect real playback traces on a paired TV and verify the recorded release against the scenarios above.

## Simulator playback and memory · 2026-12-29

Checked out `0c2718abf5e098e7f286c335d8ecb4eb936d6179` on main. Tested the previously verified AArch64 release 1.0.0 build 9 (application snapshot `ff1c8da`) on macOS 27.3 arm64, Vega SDK 2.0.15159. Verified SHA-256 `d41199ab56a7130bfcaa7d5cd42735710d5e186f05c57bf2b8b9bbff497a7c1a`. Used separate Vega Virtual Device instances and the Chinese guest UI. Account state changed in the first instance after the playback checks. Excluded the affected focus and exit measurements and stopped that instance. Repeated navigation and playback on a fresh guest instance. No TV installation or social writes.

Used `vega virtual-device start`, `vega device is-app-installed -d Simulator`, `vega device install-app -d Simulator` for the absent package and `vega device launch-app -d Simulator`. Sent short presses via `inputd-cli button_press KEY_*` in the simulator shell. Checked the simulator window with host screenshots. Used `KEY_HOMEPAGE`, `vlcm list --app-id com.yichuanhuang.bilibilivega.main` and `vlcm launch-app pkg://com.yichuanhuang.bilibilivega.main --singleton` for app switching.

- VOD played in DASH at 852 × 480. Preview and cancel, confirm seek, pause and resume worked. The 360p selection played at 640 × 360 on reopening. Restored automatic quality. A subsequent guest run returned to the same card on all 20 exits. Two captures about two seconds apart showed a change in the picture and progress bar on every opening. The final playback position was about 55 seconds into a 122-second video.
- Live search for CS2 returned playable rooms. Tested game and portrait streams, HLS, chat and the overlay. Changing the game stream from line 1/2 to 2/2 briefly blanked the picture and resumed playback. Another CS2 stream showed original quality (10000). Frames changed through 4:55. The player reported one dropped frame at 0:30 and 3:06, with unknown bitrate and frame rate. Returning after about one minute in the background restored live playback. Back restored the search result focus.
- Further guest clips played at 480 × 852, 478 × 854 and 852 × 480. On three openings, the first captured picture appeared 4.44, 3.83 and 2.82 seconds after dispatching OK. These are coarse host observations that include command, screenshot and transfer time. Window-scoped audio samples during VOD and live playback contained non-silent audio.
- The bottom panel opened with Down and focused Return to video. During 10 seconds on the host clock the VOD timer advanced 15 seconds at 1.5× and 10 seconds after selecting 1×. Holding OK for five seconds produced 12 seconds of progress in a 7.35-second window including the press and release. The next four seconds advanced by four seconds. Play/Pause stopped the clock.
- Series search first returned HTTP 412 and then an empty state on reload. A public episode opened by its supported link played as 852 × 480 DASH. Down opened the episode grid. Switching from episode 1 to 2 changed the clock from a 5:05 duration to 5:06. Switching AAC from about 154 to 90 kbps preserved progress, the selection and non-silent output. Restored automatic audio. The source had no selectable subtitle track and the UI explained that. Continue Watching listed both episodes. After pausing episode 2 at 1:20, reopening showed 1:23 after a few seconds. Episode 1 resumed separately near 0:31.
- Live controls showed an elapsed time against a zero duration and a seek hint. The quality menu showed both auto and the current tier checked, and changing the line changed the displayed preference from auto to 250. A player startup polyfill warning was observed during the first run. Playback continued.

### Remote and process lifetime

All 18 single D-pad presses moved the highlight to the intended card. A 14-key burst with 120 ms sleeps between commands ended at the expected card. A second instrumented pass used Appium 3 with `@amazon-devices/appium-vega-driver@4.0.4` on the guest. Timed from host command dispatch to the first observed focus change in the accessibility tree. Checked the final focused bounds again after the transition. These measurements include VDA and polling. Physical key-to-display latency remains unknown.

| Interaction | Correct | Median (ms) | P95 (ms) | Max (ms) |
| --- | ---: | ---: | ---: | ---: |
| CS2 grid, four directions | 36/36 | 76 | 87 | 204 |
| Live player, open controls | 10/10 | 194.5 | 216 | 216 |
| Live player, close controls | 10/10 | 337.5 | 477 | 477 |

- After terminating just the guest app, three new processes reached the first focused card in 838, 852 and 1,641 ms from launch dispatch. Some covers loaded much later. This measures initial navigation readiness with warm system caches.
- Home during active VOD stopped the process in five of five attempts across landscape and portrait clips. Relaunch opened the library and omitted the confirmation. In the three closer traces, the main app reported 256.9, 151.7 and 145.9 MiB PSS immediately before Home. It reached `STOPPED` in 1.08–1.10 seconds. Home while paused at 4:57 reproduced the same behavior in 1.05 seconds (151.2 MiB before Home, 142.5 MiB while hidden). Manually reopening the item restored 4:57.
- Filtered simulator lifecycle logs recorded a low-memory kill for an active attempt and for the paused attempt. Other attempts lacked equally specific evidence. Do not infer a precise threshold from these snapshots. At the library, Home preserved the process. Home 1.32 seconds into VOD loading at 111.9 MiB also preserved the process. After six seconds away the resume prompt waited for OK and playback resumed at 0:28. In `Root.tsx`, the route, active item and pending confirmation live in React state. Saved playback position alone cannot restore that screen after process death.
- Repeated Home from the library after 40 plays in the same process. PSS dropped from 172.4 to 166.5 MiB in six seconds away. The process and the second card both survived. This control had a higher PSS than some of the VOD attempts that stopped.
- Holding OK on two popular cards started playback on release in all four attempts (900, 1,400 and 2,100 ms and the simulator's `long` preset). In the three instrumented attempts, focus moved to Play inside `ItemMenu` after 577–591 ms and then to the player on release. The offline test invokes the original card's callbacks only. It cannot catch release reaching a newly focused control.
- Paged from Popular 1 to 6, played the middle card of the second row, then returned to that card on page 6. Five Back presses traversed pages 5 through 1. Each return settled on the first card. The page label can change before the covers finish loading.
- Checked every card in the two-column and four-column layouts. The two-column view scrolled the bottom titles into view. Playing the eighth card in four columns and pressing Back restored the bottom-right focus. Returned to three columns. The guest screenshot endpoint occasionally returned an earlier frame, so navigation checks used focus bounds and settled images.

### Simulator memory

Sampled `vlcm dump-state rm` at five-second intervals. The table reports the main app container in MiB, rounded to one decimal. Span is first to last sample. P95 uses nearest rank. Longest interval was six seconds. Swap PSS and DRM were reported as zero. The RSS field was zero throughout and is unavailable for comparison. Guest VM memory, host processes and any unreported media services are outside these measurements.

| Scenario | Samples | Span (s) | PSS median | PSS P95 | PSS peak | USS median |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| VOD with controls and pause | 12 | 55 | 200.1 | 205.7 | 205.7 | 172.2 |
| Home after first VOD exit | 11 | 51 | 166.5 | 166.9 | 166.9 | 138.7 |
| Game live, 250 | 18 | 86 | 194.7 | 198.1 | 198.1 | 166.8 |
| CS2 live, original | 60 | 297 | 209.3 | 212.3 | 215.6 | 183.8 |
| CS2 session in background | 12 | 56 | 211.4 | 211.4 | 211.4 | 186.0 |
| Fresh guest home before navigation | 12 | 55 | 100.5 | 100.5 | 100.5 | 76.9 |
| Run 1, guest home before playback | 12 | 56 | 89.4 | 89.8 | 89.8 | 66.5 |
| Run 1, 20 VOD opens and exits | 49 | 242 | 174.3 | 185.4 | 185.8 | 145.9 |
| Run 1, five minutes at home after exit | 61 | 302 | 185.8 | 185.8 | 185.8 | 157.4 |
| Run 2, five minutes at home before playback | 61 | 302 | 41.3 | 85.4 | 89.2 | 38.0 |
| Run 2, 20 VOD opens and exits | 48 | 237 | 162.4 | 170.6 | 171.6 | 149.8 |
| Run 2, five minutes at home after exit | 61 | 303 | 169.1 | 169.1 | 169.1 | 156.5 |
| Run 3, same process and clip, 20 more opens and exits | 48 | 236 | 170.8 | 173.9 | 174.4 | 158.2 |
| Run 3, five minutes at home after exit | 61 | 302 | 172.6 | 172.6 | 172.6 | 160.0 |
| Popular pages 1–6, short play and return to 1 | 15 | 70 | 186.6 | 191.4 | 191.4 | 170.7 |
| CS2 original, entire long session | 361 | 1,813 | 229.3 | 239.6 | 248.1 | 203.5 |
| CS2, both overlays closed | 120 | 600 | 222.5 | 225.9 | 227.3 | 196.6 |
| CS2, danmaku only | 122 | 609 | 229.3 | 234.7 | 238.0 | 203.5 |
| CS2, chat only | 118 | 589 | 235.2 | 242.1 | 248.1 | 209.1 |
| Search after leaving the ended stream | 13 | 60 | 239.4 | 239.4 | 239.4 | 213.4 |
| Recommended live rooms and manual quality retries | 55 | 272 | 210.5 | 219.3 | 233.0 | 195.3 |
| Local cast, 1080p60 with pause and seek | 15 | 71 | 244.1 | 245.4 | 245.4 | 218.1 |
| Local cast, 2160p30 | 9 | 40 | 289.8 | 300.4 | 300.4 | 263.7 |
| Search after stopping the final 720p source | 12 | 56 | 254.7 | 254.7 | 254.7 | 228.7 |

Each run kept its foreground process. Used the final minute of each idle window to compute retention. Removed five, six and six overlapping samples from the ends of the three mixed windows respectively. Rechecked the windows with `summarize` from `tools/compare-memory.cjs`. Run 1 retained an additional 96.4 MiB PSS and 90.9 MiB USS. PSS dipped around cycle 14 and then rose again.

Run 2 used a new process and a longer clip. PSS fell from 85.4 to 38.6 MiB during the first half minute of idle, with a temporary Appium timeout. The last minute settled at 41.3 MiB. Moving the highlight to the second card raised PSS to 61.6 MiB before the first play. Each of 20 cycles started about 12 seconds apart. Checked active audio, video and media sessions plus two distinct images about two seconds apart. All 20 returns restored focus and cleared the three playback session flags at both 1.2 and 4 seconds after Back. From dispatch to first confirmed picture the median was 2.90 s, P95 3.63 s and maximum 4.81 s. The first check started after a deliberate 1.35-second wait. Treat these as observed upper bounds.

Run 2 retained an additional 127.7 MiB PSS and 118.4 MiB USS from the pre-play idle window, calculated before rounding. The post-exit PSS range was 169.0–169.1 MiB. The initial rise includes focus, cache and first-play work. No retained active playback sessions appeared in the system samples. These flags cannot count live JS objects, pending tasks or every native allocation.

Run 3 started in the same process at the same card after run 2. All 20 picture, focus and release checks passed again. Picture confirmation was 2.92 s median, 3.53 s P95 and 3.54 s maximum. The final idle minute changed from 169.1 to 172.5 MiB PSS (+3.4 MiB) and from 156.5 to 160.0 MiB USS (+3.5 MiB). This repeat found high retention after first use and much smaller additional growth. The observations do not establish an unbounded leak. Repeat with allocation traces and control for initial cover loading and cache state before attributing the increase.

Background PSS in the first live session exceeded the documented 150 MB background budget. Compare all application processes, including helper processes, on the target before judging device behavior. [Vega memory limits](https://developer.amazon.com/docs/vega/2.0/faq) · [Memory components](https://developer.amazon.com/docs/vega/2.0/monitor-record-app-memory)

### Live entry points and endurance

- Live categories returned service code `-400` on entry and on manual retry. Read-only guest checks of the same category endpoint returned HTTP 200 with body code `-400`, with and without the web platform parameter. Recommendations still loaded. A CS2 search returned HTTP 412 once and subsequently loaded six results.
- One room stayed dark for roughly half a minute. A later visit showed gameplay after about 25–30 seconds. Switching to the second line worked. After nine seconds at Home the same process returned and reconnected without user input. Recovery took roughly 75–80 seconds and ended on the first line. A shorter stream test also recovered after 56 seconds at Home.
- The long CS2 HLS run kept the same process for 30 minutes 13 seconds of sampling. Median PSS was 215.4 MiB in the first minute and 235.6 MiB in the last minute. One transition sample counts only toward the full session. The three overlay settings ran in sequence with changing content, chat traffic, instrumentation and key input. The differences cannot isolate an overlay's cost. Messages arrived and no earlier-room messages were observed.
- Sampled moving frames through minute 15. Host screen lock interrupted visual sampling around minutes 16–20. Memory sampling continued at intervals of five to six seconds. Direct guest captures resumed by 20:16. The displayed drop count rose from 0 at 0:25 to 19 at 6:07, then returned to 0 at 9:22 and later checks. It cannot support a cumulative loss rate. Short stalls between observations cannot be ruled out.
- Around the thirty-minute mark the stream went dark and silent while embedded text stayed visible. The clock still advanced from 30:25 to 31:14. Switching lines showed playback ended, then room offline. Re-entry and manual retry both confirmed offline. The chat status still indicated a connection on the error screen. Back returned to the selected search result. Count this as a delayed end-of-stream indication. The evidence does not establish a decoder freeze.
- Four recommended rooms gave pictures in 2.88, 1.91, 2.94 and 2.79 seconds in a later guest pass, with the same host capture caveats. Back returned to each selected card. Canceling one load and moving to another room left the new stream active. The earlier slow-room cases are separate. These four observations are not a general startup bound.
- On one game stream, the service returned 250 even after selecting original (10000). The menu retained the requested value and identified the temporary lower quality. Three automatic upgrade attempts roughly 45–50 seconds apart reset the playback clock and still returned 250. During the last two attempts, the system's audio/video/media flag count went from three to zero and back to three. From the first reduced count to all flags returning took about 0.87 and 2.50 seconds at roughly 0.22-second polling. This is a session interruption measurement. Exact silence or black-frame duration is unknown.
- Restored auto in the same room. The service still returned 250, the timer reached 2:01, and all 480 system polls across 109.62 seconds reported three playback flags. A short Appium timeout during the manual test did not affect lifecycle polling. The pattern is consistent with `LiveRecovery.tick` retrying the preferred tier and `Player.tsx` destroying the current session on retry. An address that resolves successfully at a lower tier can trigger the same cycle again. Restoration when a higher tier actually becomes available has only offline evidence.

### Local playback controls

Used a temporary loopback-only HTTP range server, a single VDA reverse rule and the app's DLNA receiver. FFmpeg generated H.264/AAC stereo sources. Checked the files with ffprobe. The 1080p60 input played with audio, paused at 0:27 for two seconds, resumed and sought to 0:43. Switched to 3840 × 2160 at 30 fps, observed progress through 0:49, switched to 720p30 and stopped. Transport state returned to `NO_MEDIA_PRESENT`. A separate HLS file reached 0:56 of 0:56. These tests exercised local high-resolution inputs. The simulator screenshot size was 1920 × 1080. Bilibili guest access did not establish 1080p60 or 4K streaming.

Measured flash and tone onsets using a window-scoped ScreenCaptureKit probe. The decoded sources aligned within 1 ms. The first 1080p60 MP4 sample had a median audio lag of 394 ms over 11 markers and 392 ms over seven markers after seeking. A second file with two-second markers gave 388 ms over seven MP4 markers and 399.5 ms over six HLS markers. The picture contained a frame number. The capture distinguished about 42.2 and 43.0 frame changes per second respectively, with a 60 fps input. Capture, host composition, the simulator and the player all contribute to this path. Direct Bilibili A/V offset and sustained device output rate remain unmeasured.

- Induced local HLS faults without changing the host network. One HTTP 503 on the fifth two-second segment recovered after 1.26 seconds. The player advanced from 0 to 17 across 18 one-second checks. Holding the sixth segment until a single 16-second outage ended stalled progress at 0:09. The retried request then succeeded and the clock reached 0:27 by 35 seconds. Delaying **each** request for that segment by 16 seconds instead exhausted the observed attempts. At 35 seconds the last image and position were unchanged and DLNA reported `STOPPED`. These are controlled cast tests. They do not reproduce the room API, CDN or live quality ladder.
- With 24-second responses outstanding, Stop at 13 seconds cleared the playback session flags by the 15-second check. Late replies did not restart playback. `GetTransportInfo` returned `NO_MEDIA_PRESENT` while `GetPositionInfo` still exposed the old 0:09 of 0:56. A normal Stop after recovery also left 0:27 of 0:56 visible.
- Starting a file, stopping it and re-sending the same URI plus Play within five seconds of the first start returned successful acknowledgements without starting playback in both 720p30 and 1080p60. A different file played immediately. Delayed Play and a later re-send after 5.3 seconds worked. In `cast/castController.ts`, Stop leaves the same-URL suppression timestamp and last position intact.

### Final checks and next steps

- `sh docker/check.sh` passed in the local check container. The strict application gate passed with the same 44 known dependency diagnostics, formatting passed and the offline suites passed 13 + 16 + 6 with zero skips. The stress suite uses synthetic data for 54,000 messages and a virtual clock. It also checks stale replies, timer and receiver cleanup. The live simulator observations above used real guest playback and synthetic local cast files.
- Confirmed the AArch64 digest again using `shasum -a 256 -c` in `dist/`. Removed the test-only VDA reverse rule, temporary Appium session, automation flag, loopback servers, screenshots and generated test media. Verified the virtual device was stopped. The existing installation and hardware were untouched. No product code or package changes during this pass.
- First address cold relaunch after Home. Persist a minimal account-scoped resume intent and verify it on a new process while keeping confirmation for VOD. Investigate native media memory during background release separately. Then test a live upgrade that verifies availability before replacing a playing stream, and back off when the requested tier remains unavailable. Reproduce the key release at the newly focused card menu and the immediate same-file cast replay with platform-level tests. Recheck category and search response handling.
- Physical Fire TV deferred at the user's request. Full-device memory, actual panel fps and A/V sync, physical remote latency, private account flows, real service writes, paid tiers, dual-track subtitles and high-bitrate live recovery remain unverified. Retain TypeScript and C++ pending device evidence. No Rust experiment.
