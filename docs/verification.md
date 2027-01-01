# Verification

Read the current Git status and this log before resuming work. Each checkpoint is a local commit. Run the same tests before changing the next module. Record failures and skipped checks separately from passes.

## Current results

**[1.0.2 · Viewer 234 and Full 235](https://github.com/yichuan-huang/bilibili-vega/releases/tag/v1.0.2-builds-234-235).** See [package checks](#release-102-builds-234-and-235), [downloads](../README.md) and the [live memory handoff](#viewer-live-memory-checkpoint). Both profiles have ARMv7 and AArch64 packages. Viewer 234 reached 145.22 MB after twelve CS2 visits and 58 seconds on Home in one AArch64 simulator session. The average of two runs on Viewer 178 was 177.56 MB. The public stream varied. Repeat starts were slower and six scheduled readings were incomplete. Full 235 has offline and package checks only. Hardware testing is deferred.

**[Minimal live player study](#minimal-live-player-and-allocator-reuse).** Six separate HLS plays left 151.26 MB after Home even with only one button and a video surface. [Allocator measurements](#what-remained-after-quiet-cleanup) distinguish memory in use from free resident space. The diagnostic packages and fixtures remain private.

### Previous releases

**[1.0.2 · Viewer 178 and Full 179](https://github.com/yichuan-huang/bilibili-vega/releases/tag/v1.0.2-builds-178-179)** includes ARMv7 packages for Fire TV Stick 4K (third generation) and AArch64 packages for the Apple Silicon simulator. See the [release checks](#release-102-builds-178-and-179) and [download table](../README.md).

**[Repeated live exits](#repeated-live-exits)** follow the [viewer and web quality changes](#viewer-profile-and-web-quality) on `main`. The new code starts teardown before removal of the video surface and avoids a redundant fMP4 download on eligible streams. [36 alternating entries](#comparing-36-live-switches-without-probes) produced fewer buffer release warnings and fewer long starts. The [diagnostic guest](#tracking-the-same-objects-across-36-alternating-entries) showed a rise in anonymous PSS even after media descriptors and wrapper counts returned to baseline.

**The background target remains open.** In controlled comparisons the earlier viewer and updated viewer averaged 173.57 and 165.35 MB after [12 same-room visits](#changing-live-buffer-duration), 164.39 and 174.92 MB after [12 rapid switches](#when-to-start-live-prefetch), 176.96 and 170.56 MB after [20 visits and two five-minute waits](#five-minutes-at-home-after-twenty-switches) and 166.29 and 169.64 MB after [36 visits](#comparing-36-live-switches-without-probes). Keep the synthetic streams and diagnostic packages private.

**[Packages 178 and 179](#local-packages-178-and-179)** passed package validation on both architectures. The source passed 188 offline tests and three additional MP4 checks. On the simulator [viewer 178 played public CS2 for 30 minutes](#public-cs2-on-viewer-178). All 1,800 media states and 30 motion pairs passed. PSS was 159.05 MB at Home +58 s. Automatic return took 2.836 s.

After [repeated public CS2 visits](#repeating-twelve-public-cs2-visits) the two-run mean was 172.26 MB on viewer 166 and 176.90 MB on 178. All 48 visits restored focus. Both builds had transient incomplete media flags. The live changes reduce redundant transfers and observed video output errors. Do not claim a general reduction in background memory.

[Full 179 on the same room](#full-edition-cs2-check) ended at 181.73 MB. In [matched on-demand playback](#matched-guest-video-on-178-and-179), viewer 178 and full 179 ended at 148.95 and 152.57 MB. Both waited for confirmation and continued playback. See the [current handoff](#handoff-after-live-switching-tests) for evidence replay and the next measurement.

**[Earlier release 1.0.2 build 154](#release-102-build-154)** uses the application code from [build 148](#local-build-148). Both release packages passed validation. Build 154 passed a clean AArch64 simulator launch. Playback and memory measurements below refer to the named earlier builds. The [150 MB background target](https://developer.amazon.com/docs/vega/2.0/faq) remains open. We compare main-process PSS with 150,000,000 bytes (143.05 MiB). The device’s own accounting and behavior still need verification.

- **Seek previews.** A single 10 × 10 [preview sheet](#isolating-the-seek-preview-image) accounted for a 49.44 MiB native allocation. A smaller request reduced this to [3.52 MiB](#comparing-smaller-preview-sheets) in the diagnostic build. On the [unmodified packages](#build-148-and-143-seek-preview-comparison), 148 used 40.68–54.77 MB less than 143 after three different exits. At 15 seconds on Home, PSS was still 153.64, 163.02 and 179.69 MB. The actual seek, cancellation, preview movement and confirmation on return passed. Each build had one unavailable picture pair.
- **Catalog and live playback.** Delaying the video SDK import cut [catalog-only background PSS](#build-143-and-140-catalog-comparison) to 113–115 MB on 143. The benefit ends once media loads. A [public room on 148](#build-148-public-live-return) had 154.41 MB PSS after 58 seconds on Home. Automatic return took 2.003 seconds. All 132 media checks and five picture pairs passed.
- **Sustained HLS.** After three short casts, [30 minutes of the same stream](#build-148-sustained-hls) passed 1,800 media checks and 30 picture pairs. Main PSS at 58 seconds on Home was 161.79 MB, down 11.06 MB from 117 and within 0.06 MB of 140. After the third short cast it was already 158.54 MB.
- **Anonymous memory.** In a [separate C++ diagnostic](#page-residency-after-updateend), 90.32% of the newly resident page positions that remained on return overlapped estimated free blocks at the ends of secondary heaps. The checked regions covered 71.85% of secondary PSS. Most of the positions first appeared early in playback. [An independent run](#excluding-regions-with-inconsistent-page-counts) also found a high share at the free ends. The exact allocating function remains unknown. Keep the [current language boundaries](../Architecture.md#language-choice-for-memory-work).
- **Handoff.** All 161 offline tests passed. [Delaying SVG loading](#testing-delayed-svg-loading-in-release-packages) did not reliably improve retention. See the [handoff and local replay instructions](#build-148-handoff) before starting another experiment.

**Earlier controls on [build 140](#local-build-140)** used source `a0530d7`.

- **Memory.** The app [limits initial cover loading](#isolating-catalog-images) and [clears the decoded image cache](#releasing-decoded-covers-in-the-app). Compared with 117, all [six matched short casts](#build-140-and-117-matched-casts) had lower background PSS, by a median 8.12 MiB. Only one met the target. On the [same 30-minute HLS fixture](#build-140-and-117-sustained-hls), PSS at 58 seconds on Home went from 172.85 to 161.85 MB. Both runs had 1,800 complete media checks and 30 changing picture pairs.
- **Attribution.** [Secondary native heaps](#where-the-retained-pages-appeared) account for most of the measured growth over repeated exits. Many pages [overlap free blocks](#resident-pages-in-free-blocks). Most large increases that persisted first appeared [during early playback](#which-mappings-survived-the-first-write). The allocating function remains unknown. [Removing the overlay code](#does-removing-the-overlay-code-help) did not solve it. Keep the existing controls and [TypeScript and C++ boundaries](../Architecture.md#language-choice-for-memory-work).
- **Public playback.** A [fourth broadcast](#build-140-completed-public-live-session) completed 30 minutes with all 1,800 media checks and 30 picture pairs passing. Home PSS was 157.14, 159.70 and 160.82 MB. Automatic return took 1.76–2.26 s. Across the [first three broadcasts](#other-build-140-public-broadcasts), [two timeouts](#build-140-interrupted-public-live-session) needed manual Retry, and two windows ended at an offline-room message. Three other automatic returns took 2.75–3.75 s. [DASH playback, confirmation on return and 18 remote moves](#build-140-navigation-and-on-demand-playback) passed.

### Prior checkpoints

**Local build 117** on `perf/background-memory` uses [source `7c557d3` and these two SHA-256 checksums](#local-build-117). It has not been published. The first long run [stopped on a simulator audio error](#build-117-interrupted-run-and-audio-control). A fresh guest [completed 30 minutes of public live playback](#build-117-completed-public-live-session) with 1,800 full media checks, 30 changing picture pairs and 10 connected chat checks. Main PSS was 191.57 MiB at the median, 202.20 MiB at peak and between 165.42 and 170.91 MiB after 58 seconds on Home. All three returns reached full media flags in 2.251 to 2.260 s. The [150 MB background budget](https://developer.amazon.com/docs/vega/2.0/faq) remains at risk.

- A recent successful fallback can now [guide the next fresh live request](#return-with-a-stale-backup). In controlled outages the same working route restored three media flags in about half a second. Reversing the outage while away took 3.5 seconds, slower than starting on a newly healthy primary.
- In the [comparison of unmodified packages](#build-117-and-103-package-comparison), build 117 used less memory ten seconds after Back in all four pairs. The median paired saving was 10.08 MiB. A [diagnostic comparison](#returning-free-pages-before-idle-collection) found a similar saving across ten pairs. Direct Home and Home after Back showed no consistent improvement. See the [native allocation experiment](#process-wide-allocation-policy) before trying new languages.
- The [controlled live series](#repeated-live-returns-on-a-controlled-stream) reproduced growth across repeated Home visits. [Tracked player objects](#tracking-retired-players-across-home) did not accumulate. The JS heap grew by about 4 KiB while process PSS grew by 26.15 MiB before rendering again. Keep [TypeScript and the existing C++ modules](../Architecture.md#language-choice-for-memory-work) pending better attribution.
- [Chat recovery](#chat-after-incomplete-events) now tolerates isolated incomplete packets after authentication. [DASH playback and all 12 focus moves](#build-117-remote-and-on-demand-playback) passed. One confirmed video resume took 6.76 s. The full offline run passed 147 tests.

**Local build 103** uses [source `c08dc16` and these two SHA-256 checksums](#local-build-103) on `perf/background-memory`. The client [reduces copies when decompressing chat](#compressed-live-chat-batches) and requests collection after the retired media adapter finishes cleanup while the app is hidden. In [12 matched simulator casts](#build-103-cast-comparison), median background PSS fell from 152.52 to 144.72 MiB for HLS and from 168.79 to 158.17 MiB for 4K MP4. Playback memory varied. [Guest controls, video resume and short live playback](#build-103-guest-playback-and-focus) passed. The background budget remains a risk, especially after 4K or live playback.

On [a 30-minute CS2 stream](#build-103-long-cs2-session) build 103 changed lines automatically around a brief interruption. Main PSS was 197.58 MiB at the median, 215.35 MiB at peak and 173.58 MiB after 58 seconds in the background. Live return took 20.68 seconds once, then 2.38 and 2.69 seconds on repeat. See the [optimization handoff](#build-103-handoff) before changing the player.

**Published 1.0.1 build 90** uses [source `c157714` and these two SHA-256 checksums](#delivery-verification--101-build-90). Only documentation changed between that source and the release tag. See the [release scope](#build-90-basic-playback-and-handoff) for the final checks and deferred tests. Earlier results describe the named builds.

On build 90 in the Apple Silicon Vega simulator, two 30-minute CS2 sessions had moving pictures at all 60 sampled pairs. [Automatic quality](#build-90-cs2-category-and-home) and [original quality](#original-quality-on-build-90) used 188.6 and 208.1 MiB median main-process PSS, respectively. Both returned from Home. Background PSS remained above budget. [High-frame-rate playback and TS playlist access](#high-frame-rate-case-and-a-ts-only-room) have limitations. See the [build 90 release receiver](#build-90-release-receiver) for interruption tests, including one incomplete run.

Use the [simulator guide](simulator.md) to repeat these checks. See [architecture](../Architecture.md) for the ownership of media, network and remote state. Earlier checkpoints and rejected experiments appear below in chronological order. The last checkpoint records the next step at that revision.

| Question | Where to start |
| --- | --- |
| How can I repeat the memory comparison? | [Run the simulator fixture](simulator.md#comparing-cover-cleanup-in-unmodified-packages) and [estimate retained free memory](simulator.md#estimating-resident-free-space) |
| Which snapshots isolate the migration? | Sections A and B below plus the [matching AArch64 builds](#historical-aarch64-migration-controls) |
| How did the original JavaScript app handle Home? | [Matched HLS playback on 0.8.7 and 1.0.1](#home-during-the-same-1080p60-cast) |
| What was broken on the public release? | [Build 9 controls](#remote-and-process-lifetime), [simulator memory](#simulator-memory) and [reproduction steps](#paired-guest-procedure) |
| How do focus, video and memory compare? | [Remote grid](#remote-grid-comparison), [quick input after Back](#back-immediately-followed-by-a-direction), [episode comparison](#same-episode-on-builds-9-and-64) and [Home](#build-64-suspension-cold-starts-and-longer-live-returns) |
| What happens in a match or a network outage? | [Build 90 live sessions](#build-90-cs2-category-and-home), [line recovery](#live-playlist-retry-tradeoff) and [immediate replay](#canceling-an-adaptive-startup) |
| Which results still need confirmation? | [Background memory](#home-and-exit-after-each-live-run), [sound timing](#packaged-media-timing-control) and [an isolated output failure](#audio-failure-after-switching-episodes) |

Physical Fire TV testing remains deferred. Retain TypeScript and C++ pending device measurements. The simulator uses a different architecture, decoder and audio path. The native release and allocation changes measurably affect resource use on the simulator. No third-generation stick measurement identifies a repeatable CPU hotspot for a Rust trial. Reconsider one isolated module only after matching device runs show a remaining bottleneck, with equivalent output, improved end-to-end metrics beyond run-to-run variation and no material playback regression.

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

## Playback fixes and control runs · 2026-12-29

Started at `0c2718a`. `8e0a0d9` records the original simulator findings above. Used dedicated guest Vega Virtual Devices on the same Apple Silicon host with SDK 2.0.15159. No hardware connections, replacement installs, real sign-in or social writes.

| Revision | Change | Regression exercised |
| --- | --- | --- |
| `5b86f8c` | Save one scoped viewing intent before teardown | Process recreation, active and paused live, VOD confirmation, deep link priority and exclusion of cast URLs |
| `92f0573` | Resolve a preferred live tier before replacing media | Declined, failed, delayed and successful probes, offline cleanup and bounded startup |
| `352ed61` | Delay card menu focus until OK release | Both callback orders and immediate next tap |
| `ca9064a` | Clear DLNA ownership, deduplication and position at Stop | Same-file replay, owner isolation and non-cast playback |
| `238a41b` | Page the public area directory and use typed search | Groups, children, room listings, direct links, grouped results and service restrictions |
| `fe2bcae` | Bound slow cast segment requests and cancel stale adaptive loads | Disposed attach, single destruction and independent live timeout |
| `d378dcc` | Separate declared rates and sampled decoder drops | Invalid data, counter resets and elapsed-only live controls |
| `950e953`, `334cf17` | Version 1.0.1 build 10 and simulator observer | Host sample privacy, missing values and clock jitter |

Each fix was exercised with failing tests before implementation. Ran `npm run typecheck`, `npm test`, `npm run test:client`, `npm run test:soak` and `sh docker/check.sh`. The check container passed 13 + 36 + 8 tests, no skips. No new project type errors. The 44 known dependency diagnostics remain. The observer recorded three anonymous samples over ten seconds from the running build 9. [Simulator guide](simulator.md) covers the procedure.

Built an intermediate AArch64 Release from a fresh `git archive 334cf17` using `docker compose run --build --rm -T -e VEGA_TARGET=aarch64 build sh docker/build.sh`. VPT and 14 package entries passed. SHA-256 `9c30dadcb76ce41c37845281622c69d610d68695d812f4d78fec20ae9ad8b99e`. The SDK compatibility table still omits the RN-83 suffix for AsyncStorage and W3C Media. This intermediate package is for simulator comparison only.

The public area directory returned twelve groups. The earlier web room list returned service code `-352`. The app's public area and room directory paths returned six groups, six children and six rooms on the respective first pages. The updated keyword paths returned six CS2 rooms and one series for a known title in independent guest checks. Some earlier guest requests returned HTTP 412. These observations do not establish continuing service availability. Error handling does not retry restricted requests automatically.

### Paired guest procedure

The two build 9 controls used different fresh data directories. Each opened the same public 5:05 episode once as a guest via its episode link, with 852 × 480 DASH and overlays off. Returned to its Continue Watching card, started a five-second main-container sampler, warmed for 71 seconds, then sent OK and Back 20 times at twelve-second intervals. Verified the focus and session flags 1.2 and 4 seconds after Back. No screen captures or identifiers are retained in the repository.

An opening counts when all three playback flags appear and the central picture differs from the catalog, followed by another picture change about two seconds later. The timer starts before dispatch, waits 1.35 seconds before the first check, then polls with screenshots and roughly 280 ms between unsuccessful checks. This includes startup, IPC, the capture delay and polling granularity. It is an upper observation of picture availability, with potential stale-frame bias. Use matched procedures for comparison. The five-second sample peaks can miss brief allocations.

For each run, use the last twelve warm readings, the 240-second open/exit window starting with the first OK, then the first 300 idle seconds. The residual is the last idle minute's median minus the warm minute's median. The run-level key and memory counts below refer to separate samplers. The same app process persisted through both phases within each control. Swap PSS, ION and DRM were zero. RSS was unavailable. PSS includes shared pages in proportion to their use. A full device measurement requires separate hardware evidence.

Build 9 also reproduced both failed fast replays per run and stale Stop position in the synthetic cast checks. Additional offline tests found two issues after the initial fixes. `5b82148` retains the latest outstanding local MP4 seek across buffer updates and cancels superseded ranges. `d877198` prevents a cached card from forcing a stale start time. The original fixture saved 70 seconds and reopened at 12. This change can advance the content position in later cycles even with the same episode and remote sequence.

### Discontinuities and live startup

Ran additional AArch64 builds using the same clean archive procedure. All passed VPT checks for 14 entries and the host SHA-256 check. These are intermediate builds. Build 13 was validated as a package only. The next simulator pass includes the change to native media reads.

| Build | Source | SHA-256 |
| --- | --- | --- |
| 11 | `e5ca60d` | `f7b7904678de0d762858fc6ed93b1b4c3fe76664af2f6bc42f4ef76a919d764d` |
| 12 | `02554b1` | `afa3a487fef2944341d5eb051049f6256b842d7bb6442a4b063966fb19d8922e` |
| 13 | `c07b583` | `dc74dd746d823f1b33bd57908fe8bb08690f3b21b2265bb240ab7ee2563d6df1` |

- Build 9 returned to 0:06 after leaving the public episode at 0:50. Build 11 returned to 1:00 after leaving at 0:58. On five active and one paused Home trials, the system stopped the app in five cases and retained it in one. All six returned to confirmation without active playback. The clock after confirming and observing two frames was three to four seconds beyond the last check before Home. Held OK opened the card menu on release without starting playback in all four cases.
- On a 56-second 1080p60 local H.264/AAC source, issued these seven groups of target seconds by DLNA after four seconds of playback. The groups were 38, 4, (45, 22, 6), (39, 12, 46), 8, 28 and 6. Build 11 acknowledged every group and reported PLAYING. No group advanced by one second within eight seconds. All seven picture pairs were identical. The app still reported one session flag.
- Inspected decode timestamps in a local MP4Box replay. After jumping to 38 s, the first video fragment contained timestamps from 20.80 through 36.78 s. With the incomplete fragment discarded, it contained 36.00 through 36.78 s. Build 12 (`1846dbc`) resumed motion in 7/7 groups at 1080p60 and 7/7 groups at 2160p30. Time from final command acknowledgment to the first clock at least one second ahead was 2.768 s median and 2.790 s maximum at 1080p60, then 3.566 and 3.737 s at 2160p30. Each check includes SOAP round trips and polling. Sampled PSS peaks at the final picture checks were 217.3 and 293.2 MiB.
- In an offline 2160p30 replay of the eleven targets four times, MP4Box retained partially consumed byte ranges. Resetting the sample release cursor on a backwards jump and starting interleaved tracks at the same random access point reduced the range buffers at observation 40 from 30.5 to 6.8 MiB (`8bc3565`). This measures parser buffers in isolation. It excludes native decoders and JS heap capacity.
- Five consecutive recommended rooms on build 12 gave pictures within 2.04–3.43 s. Back restored each card. All three flags cleared by 1.26 s. A sixth room offered two original-quality routes and stayed dark until the retry budget expired after roughly two minutes. `0b49b2d` shares a 35-second deadline across initial attempts, tries the other HLS format when available and stops on an explicit service restriction. A manual retry starts a new window.

### Live interruptions and the measurement workload

During two build 12 visits to a room delivering tier 250, the app stopped responding. In one visit the clock advanced while many pictures repeated. Seven runs of nearly unchanged central pictures spanned over a second each in a 35-second burst. Only 155 of 680 quarter-second polls saw all three flags in the longer observation. The guest ended the process after roughly 147 seconds of that observation. In another visit the link to the UI stalled, the measured PSS fell from about 169 to 95 MiB, and the app disappeared. A separate 70-second check had all three flags in 280 of 280 samples.

Both SDK incident records identified a JSReactThread AppNotResponding event. Neither classified it as a memory kill. The first partial stack included native media calls. The second included UI work. Guest full memory pressure over ten seconds was 0 and 39.46 percent respectively. The records cannot distinguish an application hang, an SDK problem and effects of the observation workload. No raw reports are included.

A third visit on the same guest continued for about ten minutes. A one-second sampler observed the following consecutive periods, all with three playback flags.

| Build 12 observation | Samples | Median PSS | P95 PSS | Peak PSS | Median USS |
| --- | ---: | ---: | ---: | ---: | ---: |
| Player only | 214 | 173.6 | 178.4 | 178.8 | 151.4 |
| Quality menu, no captures | 216 | 180.0 | 182.2 | 182.8 | 157.8 |
| Menu and 37 pairs of captures | 191 | 185.5 | 186.3 | 186.5 | 163.5 |

All memory values here and below are MiB. The clock went from 441 to 621 seconds. Central pixels changed in 35 of 37 pairs. While collecting those 74 full-HD captures, guest shared memory increased from 721 to 1,307 MiB and available memory decreased from 2,244 to 1,638 MiB. Ten more library captures added another 79 MiB of shared memory with app PSS unchanged at 184.6 MiB. Ending the UI session and terminating the app left over a GiB of shared memory in the guest. No full memory pressure time accrued in that third visit. Treat frequent captures as a separate source of system load. Use fresh instances and space out picture checks on longer runs.

`fd4b6d8` counts short waits in a rolling window even when the playhead jumps. `698e0fe` increases the HLS live edge margin during recovery. `bb46f30` reads the latest media event for the live menu clock and avoids rendering a hidden clock or querying native media during render. Build 14 from `86e6e68` passed the AArch64 archive procedure and 14 VPT entry checks. SHA-256 `ecd97f1de8a2358e6c1a9e24766ac55441e9005d7fb26717e002601d648d9d73`.

On a fresh build 14 guest, chose original quality (10000) in the same room. The service still returned 250. After several short stalls the player changed from the first to the second line. Flags dropped to zero around 16.8 seconds and returned to three around 18.1 seconds. All 907 subsequent quarter-second samples had at least one flag and 815 had all three. The last observed clock was 229 seconds at 245 seconds elapsed. No further reset or change to the preferred tier occurred. This does not verify an actual upgrade to 10000. Across the entire observation, 48 of 50 picture pairs changed by at least 0.03 mean grayscale units. In a separate 35-second burst 4 of 78 pairs changed by less than 0.03, compared with 66 of 89 in the affected build 12 burst. Content and network varied. This observation supports successful recovery in this instance and still shows short interruptions. Restoring Auto showed a single selection, which survived a manual line change.

### Background media resource ownership

On build 14, five Home transitions in the same room all gave the expected return UI. One began with no active flags during recovery. Both that transition and a 60-second absence during active playback reused the same app process. The longer absence cleared the three flags by 0.64 seconds. PSS settled at 132.8 MiB and all flags returned 1.25 seconds after launch. The shorter absence during recovery retained 173.0 MiB after 5.6 seconds. Two paused trials prompted before playing and allowed either OK or Back. An active trial with a new process restored the three flags in 1.80 seconds.

All three cold returns had a corresponding SDK report with `ReclaimMediaResource` and `onBackground:media-playback`. The system stopped those processes at the transition. Generic low-memory log messages did not identify the cause. Vega can suspend the JavaScript thread while an async cleanup is waiting. [Amazon's ACR guide](https://developer.amazon.com/docs/vega/2.0/acr-summary-report)

In the old cleanup, the native release followed an awaited initialization and an awaited adapter teardown. A regression test confirmed the player was still active when the background callback returned. `f5f4bcd` uses the installed W3C Media SDK's synchronous release with a one-second timeout before saving the return record. The latest time, pause state and completion flag come from events. Normal exit still uses asynchronous release. Added coverage for pending native initialization, interrupted source changes, duplicate background events and returning to the confirmation prompt.

For repeated playback, `a03130b` defers unused subtitle and chapter requests. `c88f9b9` keeps a single bounded directory of public episode fields for quick repeats. A read-only check on the test episode returned 54 entries in a 69,717-byte season response. The cache excludes user progress and playable addresses. It accepts up to 128 entries with bounded strings, checks account scope and age on use and clears on Home and memory warning. Tests cover the saved subtitle and mask paths, first control use, expiration, cancellation, size limits, user change and listener cleanup.

Build 15, AArch64 `e8a1c69`, passed VPT and the 14-entry check. SHA-256 `6dd1286c2fcc3e4e9c0fbc4c7a4a437430bb5e8424afcc3680ae4ef777e94a04`. The guest had no matching SDK incident files after the following trials. The lifecycle history had no application entries. The probe that counts reason headers, `tools/simulator-incidents.cjs`, also reproduced the two build 12 and three build 14 events locally.

- Preview cancellation kept the first episode playing. A committed forward seek reached 0:50 and reopening the same card reached 0:52. Eight Home transitions prompted for VOD, with two cancellations and six confirmations. On each confirmation the next observed time advanced by two to five seconds. The process survived until explicitly terminated for one cold return. All seven other returns used the original process. The first pause-to-Home trial still took 1.83 seconds before the probe observed no flags.
- The prior tier-250 room was offline. Both direct entry and manual retry showed the offline message with no media flags. Back restored the selected card. In another room, all four active returns were automatic and both paused returns prompted. Warm active returns showed three flags after 2.37 to 2.69 seconds. The deliberately cold one took 4.07 seconds. The last background PSS before the deliberate termination was 178.0 MiB.
- Across these 14 transitions, the release path reported ten incomplete synchronous releases. Seven had the explicit timed-out status in the more detailed counter. The two later live cleanup warnings were separate. These counts exposed a remaining issue that a successful return and an empty incident export would have missed.
- Inspected the installed Vega W3C Media implementation of `load`, `removeAttribute` and `deinitializeSync`. `51879ec` clears the surface, pauses and detaches the media source before releasing the native handle. The SDK also registers new MediaSource objects in a global map. Only its blob URL setter consumes the entry. `d4bba04` uses this path for local MP4, detaches buffers and revokes the URL on teardown. An offline test models the registry and checks cancellation and duplicate release.

### Detach and startup checks

Build 16, AArch64 `3f7850a`, passed VPT and 14 entry checks. SHA-256 `0221a967a0353dca2dd2e05918387e0752d0261a43101af23b0c496602417dcf`. Used the same eight-visit episode sequence and six live Home transitions on a fresh guest. No matching lifecycle incidents or native release warnings were observed. Two of the 14 returns followed explicit background termination of the test process. The others kept the process. Every VOD return waited for confirmation. Five confirmed returns had measurable pre-Home clocks and advanced by three to five seconds. A sixth had no pre-Home clock reading. Two picture pairs were unchanged during this check. Warm active live returns showed three flags after 2.42, 2.41 and 2.39 seconds with motion. The cold active return took 7.10 seconds. Both paused returns prompted. Sampled time to clear all flags across the sequence was still as high as 1.86 seconds.

A public title matching the slow-room observation offered only TS HLS at original quality (10000) on two lines. Both playlist reads from the host timed out at 8.8 seconds. Dispatch to the first observed retry button took 35.62 seconds initially and 35.61 seconds on manual retry, including input and UI polling. No active media flags remained. Back restored the first card. These visits left six asynchronous cleanup warnings. `8fbbc16` sets live playlist attempts to a four-second connection timeout and a five-second overall timeout per attempt, with up to two attempts. `dca855a` distinguishes an adapter timeout from a rejected cleanup or a native release problem without recording error contents.

After the explicit cold returns, played the 56-second synthetic 1080p60 local MP4 12 times on each build using the same source. Each cycle sent SetAVTransportURI and Play, checked status from 2.85 seconds after dispatch, sent Stop and waited 1.3 seconds before reading status again. Each cycle lasted about 5.4 seconds including control traffic. Each build returned PLAYING with a positive position and three flags 12/12, then NO_MEDIA_PRESENT with zero time, duration and flags 12/12. Initial PSS differed by 10.3 MiB.

| Build | Before casting | Play median | Play peak | After Stop median | Five seconds after the sequence |
| --- | ---: | ---: | ---: | ---: | ---: |
| 15 | 146.5 | 175.8 | 184.5 | 174.1 | 178.0 |
| 16 | 136.2 | 175.7 | 179.9 | 166.3 | 166.2 |

The final increase relative to the initial reading was 31.5 versus 30.0 MiB. This short run does not establish a material PSS saving by itself. Both builds released transport state. The registry test verifies the source ownership change independently.

### Memory reclamation experiment

After the build 14 paired run, sent an SDK memory warning with `vlcm trim-app --pid <test-pid> --resource memory --level warn --action trim` on the idle library in the simulator. PSS dropped from 191.4 to 183.8 MiB by the first observation at 0.4 seconds and remained near that value for 15 seconds. This tests the combined system response. It does not identify how much a particular application allocator could release.

Tested a C++ call to `malloc_trim(0)` on Home in a private copy of build 16. Both experimental packages were AArch64. Pilot 17 (`8842dea67f14cffbfaafe84707459ccd2d2d2ae7430923ee55bc7ce4dd3d6d95`) installed but aborted on launch because the extra TurboModule was missing from the application library list. The pilot's package check had checked Cast only. Added the missing registration and a check for both names in the pilot. Pilot 18 (`9c69c7f8ca392760078839dcf202d19fe64400dc6f11ca5d4d1102e9b4009ed9`) launched and completed the eight VOD transitions, including the deliberately cold return and two cancellations.

For the six confirmed returns in order, the last PSS before relaunch was 154.7, 158.8, 162.2, 165.7, 169.5 and 171.1 MiB for build 16, versus 153.4, 158.6, 163.1, 165.3, 169.2 and 172.5 MiB for pilot 18. Paired differences ranged from −1.3 to +1.4 MiB, with a median of −0.25 MiB. The logged calls that reported releasing pages took zero to one millisecond at the script clock's resolution. The simulator showed no consistent improvement. Excluded the pilot and its generated code from the release. No forced JavaScript collection.

Five non-canceled live returns in pilot 18 had final background PSS of 149.0, 153.8, 158.7, 162.4 and 167.3 MiB, compared with 160.9, 161.5, 160.9, 165.8 and 169.1 MiB on build 16. The two runs used changing recommended content. The initial difference shrank across restarts. Background use still exceeded 160 MiB on later visits. A filtered log also recorded one incomplete cleanup in the VOD trials. Only part of the expected native call sequence appeared in that log. Treat its counts as lower bounds. Neither the guest history nor the SDK export contained a matching incident for pilot 18 at the end of the six live and eight VOD transitions.

## Interim regression · 1.0.1 build 19

Source `c523bc323cc9d8ac03f281e2ebecb4c2cabebc20`. Used a fresh `git archive` on the same Apple Silicon host with Docker, SDK 2.0.15159, React Native 0.83 and Amazon Shaka 4.16.13-r1.2. Ran the ARMv7 and AArch64 builds in order with the commands below. Both passed the strict application check, VPT, ABI, Hermes, package identity, 14 content checks, notices and the SDK digest table. Verified both copied files again on the host with `shasum -a 256 -c`. Unchanged third-party diagnostics and compatibility warnings remain. The TV package was built only.

```sh
docker compose run --build --rm -T build sh docker/build.sh
docker compose run --build --rm -T -e VEGA_TARGET=aarch64 build sh docker/build.sh
```

| Local file in dist/ | SHA-256 |
| --- | --- |
| `bilibili-vega-1.0.1-19-armv7.vpkg` | `5c98e6f3eb8118e40d054e58d2856a66d7daa6c2979a128b65dcf87217760f0d` |
| `bilibili-vega-1.0.1-19-aarch64.vpkg` | `cae847b5d051497946764c99e9628e682b93b6bb7f963a5c7c4de77191fbb770` |

The host and Docker checks with the new host-side cast harness passed `npm run typecheck`, formatting and 13 unit, 51 client and 13 stress and observer tests with zero skips. `tools/simulator-media.cjs` reproduced the same 33 files as the private comparison fixtures with identical SHA-256 values on this macOS host using FFmpeg 8.0. Range requests, HEAD, a 404, a 416, the first 503, a successful retry and the held segment were also checked over loopback. The 16-second hold took 16.01 seconds. The new sender read the empty transport with zero position and duration from the active guest. [Repeat these tests](simulator.md#reproduce-the-cast-checks).

### Same-episode controls

The table uses the paired procedure above. Each separate instance has 12 warm, 48 open/exit and 60 idle samples. PSS and USS are MiB for the main container. Play columns cover all 48 observations during the four-minute cycle, including time outside the player. End is the last idle minute. Timing is milliseconds from OK to observed picture. A static scene, command latency and polling all affect this observation.

| Build and run | PSS warm | Play median | P95 | Peak | End | End − warm | Play USS median | Picture median | P95 | Max |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 9 A | 151.01 | 180.87 | 190.90 | 191.52 | 190.76 | +39.75 | 155.01 | 2675 | 2723 | 2746 |
| 9 B | 150.43 | 181.93 | 191.16 | 191.66 | 191.64 | +41.20 | 155.95 | 2624.5 | 2993 | 3265 |
| 14 trial | 150.30 | 178.59 | 189.32 | 191.83 | 191.41 | +41.11 | 152.67 | 2674.5 | 2984 | 3068 |
| 19 trial | 150.95 | 180.70 | 191.66 | 191.91 | 191.90 | +40.95 | 153.92 | 2300.5 | 2691 | 3303 |

The two controls and both interim runs confirmed motion on 20/20 opens, the original card on 20/20 returns and no remaining flags in any of the 40 post-exit checks per run. The comparator found no missing intervals. Build 19's median picture confirmation improved in this run. Its last-minute increase of 40.95 MiB was within control variation. The final idle minute was flat. This alone cannot rule out a leak over longer sessions.

### Playback after interruption and natural completion

On the first build 19 instance, followed the paired episode run with the same synthetic sources. The 1080p60 clip paused at 0:33 and moved past a seek to 0:38. The 4K30 clip played from 0:05 through 0:45 with picture changes and 18 audio markers in a 36-second sample. The 720p30 and 1080p60 quick replays both reached 0:02, with three session flags. Each explicit Stop cleared position, duration and flags.

- The first GET for the fifth HLS segment returned HTTP 503. The retry arrived 1.27 seconds later. Playback reached 0:19 at 19 seconds. With segment six withheld for a single 16-second window it reached 0:28 at 36 seconds. With every attempt for that segment delayed by 16 seconds, playback reached 0:31 at 38 seconds. Both old controls had stopped at 0:09. Stopping at 13 seconds during a 24-second delay kept position and duration zero through the final check at 32 seconds.
- Window-scoped audio and guest frame numbers suggested median audio lags of 336, 330 and 351 ms on initial MP4, after a seek and on HLS. These use 12, 3 and 14 markers. The two old controls had 348/349/339 and 347/332/351 ms. The host screen video feed was unavailable, so frame timing used the midpoint of guest screenshot requests. Median capture latencies were 160–163 ms. This is an unresolved end-to-end offset with timing uncertainty. No global playback offset is applied.
- With rapid screenshots, available guest memory fell from 2,363 to 216 MiB. Shared memory peaked at 2,292 MiB. Full memory pressure rose by 4.27 seconds. The harness paused intensive sampling, then reduced capture frequency after available memory recovered above 2 GiB. The app instance survived. The history and SDK export contained no matching incident. The apparent 4K peak of 230.3 MiB versus 256.3 and 266.1 MiB on earlier controls is confounded by guest reclamation. Recheck in fresh guests with the same sparse observations on both versions.

A separate test caught a remaining problem. Seek to 0:52 of a 0:56 HLS, 720p30 MP4 or 1080p60 MP4 source and let it finish. In all three trials the transport was still PLAYING and all three session flags remained at the last check 25.5 seconds after the seek. The end message was visible on the TV. OK on the HLS clip restarted it. Sending Play for the 720p30 clip left it at 0:56.

Offline tests reproduced an active decoder at completion, a final event overwriting the terminal state, loss of Play when issued immediately after Seek, and loss of the selected speed on decoder replacement. `afaea53` releases the completed session and retains replay controls. `ff0bf95` applies the menu rate once per source. Coverage includes local and sender replay, a paused seek, immediate seek and play, completion across Home, repeat, next and held OK.

## Release regression · 1.0.1 build 20

Built source `aeab4b0df82a7554b97758e7b8d7badf635776f1` from a clean archive on the same host using the two Docker commands above. Both releases passed the strict application gate, VPT, ABI, identity, Hermes and 14 package entry checks. Rechecked the local files with `shasum -a 256 -c` in `dist/`. Used only the AArch64 release on new guest instances. Left the existing simulator installation and physical hardware untouched.

| Local file in dist/ | SHA-256 |
| --- | --- |
| `bilibili-vega-1.0.1-20-armv7.vpkg` | `818b0000778307ea2f3b45a9056ec927bd3f003dc3d8e9a66fb45186003d5ba4` |
| `bilibili-vega-1.0.1-20-aarch64.vpkg` | `09f32597a97c9eefa27942ce257d6efa9f4b35857021b32232367bf65af8a7cc` |

### Seeking, finishing and replay

Used the [seek and completion procedure](simulator.md#seek-and-completion-checks) after the four-file sparse comparison in the first guest for each version. Timed runs probed the clock after the last acknowledgment in a group. These are application and sender observations, including polling time. The old build continued to report PLAYING at the final target with unchanged pictures, even in guests without any increase in the full pressure counter during the preceding comparison.

| Source | Build 9 advanced with motion | Build 20 advanced with motion | Build 20 median to target + 1 s | Slowest | Build 20 PSS high sample |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1080p60 MP4 | 0/7 | 7/7 | 2,771 ms | 2,783 ms | 224.6 MiB |
| 2160p30 MP4 | 0/7 | 7/7 | 3,574 ms | 3,714 ms | 310.1 MiB |

After a seek to 0:52 on the 56-second clips, all four natural finishes reported STOPPED with no remaining playback flags. The first samples showing both conditions were 4.58, 5.61, 5.53 and 4.57 seconds after the seek. The sender kept the completed position and duration for replay. Pressing OK on HLS and sending Play on 720p both reached 0:04 and 0:07. The post-end 1080p60 seek waited at 0:12, then Play advanced to 0:17 and 0:20. On HLS, Seek to 0:12 immediately followed by Play advanced to 0:16 and 0:19. Explicit Stop restored zero position and duration on all four. Build 19 had kept all three flags active at the last observation after natural completion.

The host-side harness at `be1e89f` ran both command blocks in [the simulator guide](simulator.md#reproduce-the-cast-checks) on build 20. Checked all 37 reported transport states, positions and durations. Both immediate 720p plays reached 0:02. The HLS runs with the first 503, one 16-second outage and repeated 16-second delays reached 0:19, 0:29 and 0:30 respectively. Stop during a pending 24-second response still reported empty at the last check. This covers local transport through the app receiver. It does not test discovery from a separate phone.

The simulator's standalone audio pipeline did not yield an independent tone reference. One sink could not open and another ran without any detected tones. Excluded these from the A/V analysis. The combined media path remains the available comparison.

### Extended 4K seeks

The short jump test missed a native crash. On a fresh build 20 instance, played the same 2160p30 MP4, waited five seconds, then sent the same seven groups in a loop. Waited seven seconds from the last acknowledgment of each group. Recorded main PSS, USS, process continuity and playback flags once per second, plus the clock at three and five seconds. Compared a picture pair in group five of each cycle. Summed requested byte ranges at the loopback server, including requests that might subsequently be canceled. This is an upper bound on delivered bytes.

The first two groups advanced. The process exited during the 45, 22, 6 burst, about half a second after its first command. The receiver then refused the remaining requests, including Stop. The SDK report identified a native SIGSEGV and the crashing thread's first 15 frames were in the Vega W3C Media library. The last main PSS sample before the burst was below 250 MiB. No lifecycle kill reason was recorded. This locates the failure in time without identifying its precise native cause. `1a53957` adds a dedicated counter and a synthetic header test. No incident contents or stack addresses are published.

Two offline tests exposed separate risks. A backward discontinuity could leave distant future ranges in both source buffers, so a later seek could hit an old range with the file reader still far behind. The sender could also produce three native current-time assignments before the previous seek completed. Canceling the network read happened too late to suppress these assignments.

Built isolated AArch64 probes from the archived build 20 sources with the changes below. Each passed the type gate, VPT and 14 entry checks in the same Docker SDK image. Probe 21 discards disjoint future ranges on a backward MP4 seek, waits for both tracks to finish removal and rechecks the newest target. Probe 22 also combines positions from the same sender burst before setting native time. Local remote input stays immediate when the decoder is ready. A busy decoder gets a bounded wait. Releasing it cancels the pending assignment.

| Probe | AArch64 SHA-256 |
| --- | --- |
| 21 | `cc1b748c1ee9908ad9bc873b4f1a37328801b7832ce16adb37aece30999f3e53` |
| 22 | `0812e27070486fab023ad6185085123c762a19d24b3d035c9bdba9cd0e93f8aa` |

Repeated build 20 in a clean guest. This time it survived the first burst. Group 8 stayed at 0:38 with one flag and no new range requests. Groups 15 and 16 stalled at 0:38 and 0:04 in the same way, ending the run after two consecutive failures. Stop still worked. The history and SDK reports contained no app incident. For the following comparison, a pass requires three flags and a PLAYING clock one to seven seconds beyond the final requested time at the five-second check. Each group has six one-second readings. Measurements start after the last seek acknowledgment in each group.

| First 16 groups | Advanced | PSS median | P95 | Peak | USS median | Range requests, MiB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 20, repeat | 13/16 | 282.4 | 305.5 | 315.7 | 258.5 | 483.6 |
| 21, `415ac3d` | 16/16 | 255.6 | 274.6 | 282.0 | 227.3 | 510.7 |
| 22, `8564aa4` | 16/16 | 255.0 | 276.2 | 278.9 | 228.6 | 453.0 |

| All 35 groups | Advanced | PSS median | P95 | Peak | USS median | First → last cycle median | After Stop | Range requests, MiB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 21 | 35/35 | 275.4 | 303.1 | 307.0 | 247.2 | 238.9 → 298.8 | 227.3 | 1,084.0 |
| 22 | 35/35 | 279.0 | 307.8 | 311.1 | 252.6 | 241.2 → 301.1 | 251.4 | 881.3 |

The five picture pairs changed on both probes. In each group the clock had advanced by one second at the three-second check and three seconds at the five-second check. No increase in the guest full memory pressure counter and no matching incident in either run. The requested ranges shrank by 18.7% with the 350 ms sender delay. The runs still showed rising PSS. Exit memory was higher on 22, and the failing build 20 did less playback work. A successful attempt cannot exclude another native crash.

### High-rate MP4 prefetch trial

Probe 23 used `8564aa4` plus a file-size and duration estimate for MP4 read-ahead. The high-rate fixture's target fell from ten to six seconds. The lower-rate 720p and 1080p60 inputs kept ten seconds. The AArch64 package passed the same archive, type, VPT and entry checks. SHA-256 `3576b2ad8125d5dbb4aa975679e37b245b836c43cc9171502133bcb00f9d95cc`.

The 35-group jump test passed 35/35 with motion at all five picture checks. Over 210 samples, main PSS median, P95 and peak were 263.9, 283.1 and 286.8 MiB. USS median was 235.8 MiB. Cycle medians still rose from 232.0 to 281.2 MiB. After Stop the last sample was 224.3 MiB with no playback flags. The server received 662.0 MiB of range requests. There was no full pressure increase or app incident. These are independent guest boots. Recheck the apparent reduction against the buffering cost.

Followed each extended trial with the [paced 4K test](simulator.md#paced-4k-reads). Used identical bytes with about 84 ms of server-side waiting per 256 KiB plus ordinary I/O time. Each source played for 51 seconds, followed by Stop and five seconds at the catalog. Checked one-second transport and memory samples, three picture pairs and a twenty-second window of audio markers. The longest response wait was about 8.1 seconds. The same simulator window and synthetic audio were used throughout. An interval between successive tones measures interruptions, not absolute A/V synchronization.

| Probe | Additional wait | Samples | PSS median | P95 | Peak | PSS after Stop | Last clock at 51 s | Max tone gap |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 22 | 0 s | 51 | 283.2 | 285.9 | 293.6 | 231.8 | 49 s | 2.002 s |
| 22 | 3 s | 51 | 265.6 | 273.0 | 274.7 | 239.4 | 49 s | 2.001 s |
| 22 | 8 s | 51 | 269.3 | 270.8 | 271.0 | 239.0 | 49 s | 2.001 s |
| 23 | 0 s | 51 | 250.6 | 252.9 | 252.9 | 218.4 | 49 s | 2.000 s |
| 23 | 3 s | 51 | 258.7 | 259.4 | 259.4 | 206.2 | 49 s | 2.002 s |
| 23 | 8 s | 51 | 254.9 | 255.7 | 255.7 | 211.0 | 45 s | 5.351 s |

With the long wait on probe 23 the 25-second position repeated for three more samples, with two flags at observations 28–30. The same test on 22 had continuous progress. The shorter window saved memory during seeks at a measurable cost to ordinary streaming. Rejected the always-short setting. Neither guest reported a matching lifecycle incident. For these tests the three sessions follow each other in the same process after 35 seeks. The previous scene influences the absolute PSS.

Probe 24 preserved the ten-second target at startup, during steady playback and on isolated jumps. A second seek within one window temporarily enables the rate-based estimate. The reader checks elapsed time on each pump and restores its full goal after ten seconds without another jump. The offline test covers an invalid duration, unavailable file size, a clock reset, recovery of the larger target and multiple data rates. AArch64 SHA-256 `39683777dd1dbc703851600f2c188e756d045c81e6408d8576ed9f5246d4541d`. VPT and entry checks passed.

All 35 checks showed progress on probe 24, with five changed picture pairs and no matching incident. The 210 PSS readings had a median of 247.9 MiB, P95 of 257.1 and peak of 257.3. USS median was 222.5 MiB. The last two cycle medians were 253.6 and 252.7 MiB. After Stop the last reading was 220.4 MiB. The server received 671.0 MiB of requests. The same procedure on 22 reached a higher peak of 311.1 MiB. Do not ascribe the entire difference to prefetch. The timing of native reclamation and JavaScript collection also varies.

`887593d` adds the paced server to the reproducible tools. The host reproduced the same 33 fixture files byte for byte. A HEAD request and an invalid range left the outage pending. Read back 262,144 bytes from the generated 4K file in each valid range and compared them with the source. Normal, 3-second, repeat and 8-second responses took 0.095, 3.091, 0.090 and 8.090 seconds over host loopback.

The three steady tests on 24 ended at 49 seconds. Each produced all ten tones, all three picture checks changed and no positive transport clock reading repeated.

| Probe | Additional wait | Samples | PSS median | P95 | Peak | PSS after Stop | Last clock at 51 s | Max tone gap |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 24 | 0 s | 51 | 234.8 | 238.9 | 239.1 | 207.6 | 49 s | 2.000 s |
| 24 | 3 s | 51 | 236.9 | 241.0 | 242.4 | 205.8 | 49 s | 2.000 s |
| 24 | 8 s | 51 | 232.5 | 239.6 | 239.6 | 215.1 | 49 s | 2.001 s |

One extra test combined the two workloads. Start the paced 4K clip with the 8 s wait on the first read at or past 48% of the file. Seek to 2 s at wall time 4 s and to 12 s at 8 s. Monitor through 41 s. On 24 the clock stayed at 25 s for four consecutive samples. Playback flags dipped on observations 26–28. The longest gap in the 26 s tone window starting at 10 s was 4.944 s. Clock at the last observation was 38 s. The source did recover and Stop cleared the flags.

On a fresh guest with probe 22 and its full ten-second goal the same test ended at 38 s with the same three reduced flag samples and a longest tone gap of 4.849 s. The first delayed response was requested around 20 s into both runs. There was no interval over 0.23 s between successive server completions before the outage. Both sessions had been reading almost continuously. The test shows an interruption on both builds when a seek and network loss coincide. It does not show a gain from requesting a larger window in that situation. Kept the conditional policy in `6071e42` after the host type check and 13 + 60 + 14 tests passed without skips.

## Release regression · 1.0.1 build 25

**Package source** `1f740795cbf8243ade23e6963567d370cd45ae1d`. Built from a clean `git archive` on Apple Silicon using SDK 2.0.15159, RN Vega 0.83 and Amazon Shaka 4.16.13-r1.2. Used `docker compose run --build --rm -T build sh docker/build.sh` for ARMv7, followed by `docker compose run --build --rm -T -e VEGA_TARGET=aarch64 build sh docker/build.sh` for AArch64. VPT, native ABI, manifest identity, Hermes, notices, SDK digests and all 14 package entries passed on each target. Checked SHA-256 again after copying each file to `dist/`. Same SDK compatibility table warnings as above.

| Local file | Bytes | SHA-256 |
| --- | ---: | --- |
| `bilibili-vega-1.0.1-25-aarch64.vpkg` | 2,027,043 | `26ab497a42010c5e4c74e2d5354265b92676e0ffa168431bd7dc44857cbf10e0` |
| `bilibili-vega-1.0.1-25-armv7.vpkg` | 1,986,844 | `1bb4b27fb6ce26b7b4d529cb21e7c219131f517c078cb7520748731c732d5927` |

The host and `sh docker/check.sh` passed strict application checks, 13 unit tests, 60 client tests and 14 stress and harness tests, zero skips. The container also checked formatting. The pinned declaration files still produce the 44 expected diagnostics. Only AArch64 Release packages went to new, empty simulator profiles. No TV was connected or used. The pre-fix runtime comparison here uses release 1.0.0 build 9. The original JavaScript and migrated TypeScript baselines are recorded separately at the start of this log.

### Seek, completion and replay

Used the [same seven seek groups](simulator.md#seek-and-completion-checks) on each MP4 immediately after the first four-clip comparison. The target was the last requested second in each group. All 14 build 25 observations advanced, played moving pictures and reached target + 3 s at the final status check. On build 9, all 14 stayed at the target with no change in the picture pairs.

| Source | Build 25 advanced | Time to observe target + 1 s, median | Maximum | Highest PSS sample |
| --- | ---: | ---: | ---: | ---: |
| 1080p60 MP4 | 7/7 | 2,853 ms | 2,880 ms | 209.4 MiB |
| 2160p30 MP4 | 7/7 | 3,740 ms | 3,942 ms | 276.0 MiB |

Compared with the shorter build 20 run, the medians rose by 82 and 166 ms. The new sender path waits for the last command in a burst. These intervals include polling and a second of advancing video. They are distinct from a remote key response measurement.

After seeking to 52 s on a 56 s file, all four finishes reached STOPPED, cleared the three playback flags and kept the completed position until replay. The first observation with both conditions came at 4.60, 5.59, 6.61 and 4.56 s. For 1080p60 all flags were already clear at 5.60 s, one poll before the sender reported STOPPED. The replay results were as follows.

| Replay action | First and second playing positions |
| --- | --- |
| HLS, press OK | 4 s and 7 s |
| 720p30 MP4, send Play | 4 s and 7 s |
| 1080p60 MP4, seek to 12 s, verify paused there, then Play | 17 s and 20 s |
| HLS, seek to 12 s immediately followed by Play | 16 s and 20 s |

All four explicit Stops returned zero position, zero duration and no active flags. No matching guest history or exported incident appeared on this instance at that point.

### Reproduction on the public harness

At host-tools revision `e6eb6a1`, all 33 original fixtures matched the previous SHA-256 values. The additional audio control matched the independently generated timing copy, SHA-256 `f835a4788f46ac3a82374586336f727031b3526dcf06b0e885cea60dc3fadfc4`. The host test first failed because the server returned 404 for the new clip. The sender and loopback server now allow its exact path. Host type, unit, client and stress checks passed, 13 + 60 + 15 with no skips. The extra test runs on the host. The player and package sources are unchanged.

Ran the [documented sender and replay sequences](simulator.md#reproduce-the-cast-checks) on the first build 25 guest. Verified 37/37 expected states, durations and positions. Each immediate replay reached 2 s. HLS reached 19 s after one HTTP 503, 29 s after one 16 s block and 30 s with a 16 s delay on every attempt. On both old controls that last case stalled at 9 s. Stop during a pending 24 s response still reported an empty transport with zero position and duration 19 seconds later. The separate timing command paused at 6 s, resumed through 12 s and cleared both fields after Stop.

All three paced 4K commands reported PLAYING at 49 s. The combined seek and delay command reported 39 s. Each Stop returned an empty transport with both times zero. The sender waits for command acknowledgments, so its combined run lasts a little longer than the separate wall-clock test. No matching history or exported incident appeared at the end of these commands.

### Matched playback memory

Ran the [low-frequency comparison](simulator.md#low-frequency-video-comparison) twice per build in separate guest profiles. One minute on Popular, then four identical 56 s slots, then another idle minute. Each clip played for 47 s. The nine timed readings span seconds 5 to 45. The two controls and the two new runs used the same 56 s H.264/AAC files, no comments and no signed-in account. The source rates below describe the files. The guest display and the test did not verify physical refresh rate.

Main container, MiB. Each cell gives the pooled **median / nearest-rank P95 / maximum** across two runs. For 18 samples the nearest-rank P95 is the maximum. The last column compares each idle or playing median to that build's own warm median. N is per build.

| Scene | N | PSS 9 | PSS 25 | USS median 9 → 25 | PSS over warm 9 → 25 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Popular | 24 | 101.5 / 101.7 / 101.7 | 101.1 / 101.5 / 101.5 | 77.6 → 77.3 | 0 → 0 |
| 720p30 MP4 | 18 | 165.3 / 169.6 / 169.6 | 164.7 / 167.1 / 167.1 | 137.3 → 136.3 | 63.8 → 63.7 |
| 1080p60 MP4 | 18 | 182.1 / 186.5 / 186.5 | 174.0 / 176.6 / 176.6 | 153.5 → 145.6 | 80.6 → 72.9 |
| 2160p30 MP4 | 18 | 248.6 / 255.6 / 255.6 | 229.9 / 239.2 / 239.2 | 220.1 → 201.5 | 147.2 → 128.8 |
| 1080p60 HLS | 18 | 198.7 / 203.2 / 203.2 | 197.3 / 202.2 / 202.2 | 170.2 → 169.0 | 97.2 → 96.2 |
| After Stop | 24 | 194.5 / 200.0 / 200.0 | 191.8 / 192.8 / 192.8 | 166.0 → 163.4 | 93.1 → 90.7 |

- The 1080p60 MP4 medians were 180.5 and 185.8 on 9 against 176.0 and 173.5 on 25. For 4K the two pairs were 248.2 and 249.1 against 230.3 and 229.4. Both new medians for each of these MP4 files fell below the two controls. Each profile contributes only one play of each file. The changes include several fixes since 9, so the difference cannot be attributed to a single one.
- After Stop the old idle medians were 189.1 and 200.0 against 192.7 and 190.8. This variation exceeds the pooled improvement. The 720p30 and HLS differences were also small. An earlier single run on 20 had reached 208.5 during HLS and 210.9 after exit. The order control below tests the effect of playing HLS after other sources.
- On each build all 72 playback samples showed three session flags, with the clock advancing between checks. All 16 picture pairs changed and all eight audio windows contained sound. Clocks advanced 39–41 s across the 40 s between checks. The flags were clear and transport empty in all 16 post-Stop checks per build. Position and duration were zero in 0/16 on 9 and 16/16 on 25.
- All four runs kept their initial process. The largest within-stage sampling interval was 5.01 s. Guest available memory stayed above 2,230 MiB. Full pressure did not increase during any of the four comparisons. Reported swap and graphics readings were zero. RSS was unavailable. These observations exclude other processes, unsampled peaks and hardware decoder allocations.

### Audio timing on Pause

In the second profile for each build, ran the [audio control](simulator.md#audio-timing-control) after the sparse comparison. The copied H.264 streams had identical SHA-256 values, both tracks started at zero and all 28 decoded AAC marker onsets were within 1 ms of the nominal two-second pattern. The measurement used window-scoped audio sample presentation times, no microphone, and matching against the frame number printed in the source. The two host thresholds for the captured signal were 0.00012 for the final sound and 0.009 for the louder marker. The original audio and screenshots were discarded. Four pauses came 6.4 s after Play acknowledgment with two seconds of waiting before resume. The fifth interval ended with Stop.

| Observation, ms | N per build | Build 9 median (range) | Build 25 median (range) |
| --- | ---: | ---: | ---: |
| Apparent audio lag | 14 | 351 (339–357) | 351 (333–365) |
| Last sound relative to Pause acknowledgment | 4 | +254 (245–274) | +272 (264–281) |
| First sound relative to resume acknowledgment | 4 | +227 (223–240) | +232 (224–233) |
| Estimated final frame relative to Pause acknowledgment | 4 | +29 (11–47) | +46 (40–54) |
| Screenshot request latency | 15 | 162 (146–189) | 161 (143–252) |

The last audible data after Stop arrived at +263 and +250 ms. The median lag between audio timestamps and the capture callback itself was 54 ms on both runs. Each paused check had a readable frame number. The sender reported PAUSED_PLAYBACK at 6, 13, 19 and 26 seconds on build 9 and 6, 13, 20 and 26 seconds on build 25. The frame estimates share one time origin per interval, so the markers are correlated. The acknowledgment is measured on the host, outside the native player. The emulator path still has an apparent offset. This control cannot isolate the decoder, emulator, host composition or capture. Do not apply a fixed offset to the TV package on this evidence.

### Interrupted order control and audio isolation

The first attempt to start the HLS-first comparison on 25 failed a release check. In the first playback, all nine samples had three flags. The 4–43 s clock observations, both picture pairs and a nine-second window of audio showed activity. PSS median was 166.0 MiB, peak 171.8. At the 1.3 s post-Stop sample, the transport said NO_MEDIA_PRESENT with both times zero but one session flag remained. The strict comparison stopped there. A later check showed zero flags. The missing 4 s reading and the type of that one flag cannot be recovered. Full memory pressure did not rise.

In this instance, subsequent HLS plays reported player error 3. Retrying from the TV did not restore stable playback. Switching to 1080p60 MP4 advanced to 8 s before stopping. Restarting only the app did not repair HLS. The SDK export and lifecycle history had no matching incident. The following additional checks were separate from the memory comparison.

- Compared the same H.264 picture stream with and without the AAC track. The video SHA-256 matched across the files. With no audio track, build 25 reached 38 s with moving pictures. With audio, it stopped at 9 s. Filtered error categories included `novaaudiosink`, `InvalidArgumentError`, `GST_MESSAGE_ERROR` code 10 and the native media error. The standalone Nova sink did not start an independent tone pipeline and supplies no calibration.
- Following the format and app comparisons in [Amazon's playback triage guide](https://developer.amazon.com/docs/vega/2.0/triage-guidelines), built a temporary AArch64 copy of TypeScript baseline B with the original identity. Used `git archive c58ff0a`, replacing only `docker/verify.py` with the corrected checker from `1f74079`. Ran the same AArch64 command. Version 0.8.7 build 7 passed VPT and all 14 checks, SHA-256 `09331b64f7ac7036617a198a56ad2524e442bc0c3e6403ad88128da6f360fead`. Only installed in the affected, temporary simulator after checking the original identity was absent and stopping the new app.
- Baseline B also stopped at 8 s with the audio track. It retained a flag until Stop. The window-scoped meter found zero non-silent buffers in 27 s. The same picture stream without audio reached 31 s at the 32 s check. The audio sink failure therefore reproduced across two identities and app processes on this guest. Its trigger is unresolved. Do not count this guest as a successful comparison, classify all error 3 events as audio problems or disable audio in production.

On a new build 25 guest, the same HLS clip then passed three times, followed by two 4K and HLS pairs. Repeated the audio isolation test after twelve more HLS Stops. The AAC and silent clips both advanced through 31 s at the 32 s check. All five picture pairs on each changed. The AAC copy had 105 non-silent buffers across a 27 s observation. The silent copy had zero. No matching application incident in this guest's lifecycle history or SDK export.

For the twelve additional HLS cycles, used playback durations of 47, 5, 6, 11, 9 and 5 s twice. All reached PLAYING with three flags. Probed the individual flags approximately every 160 ms after each Stop, including checks at 1.3 and 4 s. Four cycles had no flag on the first poll. Eight still had only `media-playback` briefly. The first clear reading came at a median of 1.022 s and a maximum of 1.048 s. All 24 checks at 1.3 and 4 s were clear, and the final transport in each cycle was empty with zero times. This does not identify the single leftover flag in the interrupted attempt.

### HLS first and after 4K

Used the [order control](simulator.md#low-frequency-video-comparison) in two complete, independent guests per build. The interrupted guest above is excluded. Idle and playing observations use the same five-second cadence. The table shows main PSS in MiB as median / P95 / maximum. USS and the change from the initial idle median are in build 9 / build 25 order. The final two columns show individual run medians within each build.

| Stage | N per build | PSS 9 | PSS 25 | USS median | PSS over warm | Runs on 9 | Runs on 25 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Popular | 24 | 98.4/100.5/100.5 | 99.7/101.4/101.4 | 77.3/77.6 | 0.0/0.0 | 96.5/100.3 | 98.4/101.1 |
| HLS 1 | 18 | 167.0/176.3/176.3 | 168.4/174.3/174.3 | 141.2/141.0 | 68.6/68.6 | 164.0/174.1 | 165.7/169.4 |
| HLS 2 | 18 | 173.0/176.9/176.9 | 173.1/179.3/179.3 | 146.3/146.8 | 74.6/73.4 | 170.9/175.5 | 170.2/178.4 |
| HLS 3 | 18 | 175.8/184.1/184.1 | 181.1/186.9/186.9 | 149.8/155.6 | 77.4/81.4 | 171.6/182.3 | 180.4/186.9 |
| 4K 1 | 18 | 256.9/263.8/263.8 | 246.8/250.0/250.0 | 229.9/220.9 | 158.5/147.0 | 255.1/256.9 | 245.3/249.7 |
| HLS 4 | 18 | 195.4/202.1/202.1 | 204.8/212.3/212.3 | 168.8/177.7 | 97.1/105.0 | 190.3/196.9 | 206.2/204.2 |
| 4K 2 | 18 | 268.0/271.8/271.8 | 250.2/257.2/257.2 | 242.6/224.4 | 169.6/150.4 | 269.2/265.8 | 249.7/252.7 |
| HLS 5 | 18 | 205.3/221.4/221.4 | 211.8/217.0/217.0 | 179.2/185.0 | 106.9/112.1 | 189.9/220.0 | 209.8/213.5 |
| Idle | 24 | 199.0/216.1/216.1 | 215.4/216.6/216.6 | 172.9/188.5 | 100.6/115.6 | 182.0/216.0 | 215.0/215.4 |

The first two HLS sessions had similar medians across the releases. Both 4K sessions used less memory on 25. The first HLS immediately after 4K used more on 25 in both pairs. The last HLS and idle results varied substantially on 9. The idle PSS median pooled across both new runs was 16.4 MiB higher. Neither the lower single-sequence residual nor the higher alternating result establishes a general exit saving.

The four complete runs produced 404 observations with unchanged foreground processes. All 28 plays showed motion, audible data and advancing clocks. All 56 post-Stop checks had zero flags. Both transport times cleared in 28/28 on 25 versus 0/28 on 9. Minimum reported guest availability was 2,056 MiB. No increase in full pressure.

### Direct simulator window observations

After the second complete order control on each build, measured the same three clips for about 30 seconds apiece with ScreenCaptureKit. The older fixed detector missed all flashes when the simulator window was 1160 × 568. Excluded that pass. Located the monochrome region using a coarse grid of brightness counts on the generated video. The corrected 12-point test checks the interior at 37, 40, 43 and 46 percent across and 33, 37 and 41 percent down. The old guest had an extra calibration pass before these observations. Used presentation timestamps for both media types. Compared each flash with a nearby tone, with a maximum allowed separation of 0.9 s.

| Input | Screen buffers 9 / 25 | Span in s 9 / 25 | Visible changes/s 9 / 25 | Matched markers per build | Median audio lag in ms 9 / 25 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1080p60 MP4 | 1,321 / 1,310 | 29.79 / 30.39 | 36.93 / 36.55 | 15 | 404 / 404 |
| 1080p60 HLS | 1,491 / 1,238 | 29.91 / 30.94 | 40.69 / 35.00 | 15 | 401 / 410 |
| 2160p30 MP4 | 1,341 / 1,239 | 29.76 / 30.87 | 29.10 / 27.96 | 15 | 343 / 367 |

One extra flash without a matching tone at the edge of each new HLS and 4K sample was excluded. The two 1080p60 inputs have the same video stream. Counts of changing regions depend on capture cadence as well as the emulator compositor. The HLS observation on 25 had fewer screen buffers. These rates cannot be used as decoder fps. The timing method and control clip differ from the earlier Pause test that used guest screenshot midpoints. Keep the lag estimates separate.

### Longer alternating session

Kept the same build 25 guest after the second order comparison and direct window checks. At this stage the app had already played ten sources. Sampled a new local idle reference, then six more pairs of 4K30 MP4 and 1080p60 HLS with the same 56 s slots and a final idle minute. The comparison below starts from a used player, so its baseline differs from a fresh Popular session.

| Stage | N | PSS median / P95 / high, MiB | USS median | PSS over local idle |
| --- | ---: | ---: | ---: | ---: |
| Before | 12 | 226.2 / 226.2 / 226.2 | 197.9 | 0 |
| 4K30 | 54 | 274.2 / 286.6 / 287.5 | 245.9 | +48.0 |
| HLS | 54 | 225.3 / 230.2 / 230.8 | 197.0 | −0.8 |
| After | 12 | 230.6 / 230.6 / 230.6 | 202.3 | +4.4 |

All 12 plays passed the picture, sound, progress and process checks. All 24 Stop observations were clear. Main PSS medians by pair were 268.6, 264.8, 273.7, 278.8, 286.5 and 281.0 MiB for 4K and 209.5, 224.2, 227.6, 223.4, 227.2 and 228.8 for HLS. The last two 4K medians were above the first two, and stop memory varied. The last idle minute was stable, but remained well above first launch. Guest available memory never went below 1,581 MiB. Full pressure was unchanged. No matching lifecycle or crash incident was found. Continue checking longer sessions and native memory separately on the target.

### Playback menu and drop counters

Used two more fresh profiles, each with the sequence 1080p60 MP4, 1080p60 HLS, 4K30 MP4, HLS, 1080p60 MP4, 4K30 MP4. Read playback statistics near 8 s and 37–39 s, with about 23 s of window capture between those readings. The final statistics close on 25 initially failed the harness's immediate full-screen assertion. The next tree already showed full-screen playback at 40 s. Excluded the incomplete clip and repeated it with a bounded check for focus to return. The repeat passed.

For each build all 12 recorded samples on the six complete plays showed zero drops. The old display read an instantaneous SDK counter. The new one keeps observed drops through resets, so neither value proves that every input frame reached the display. Every clip advanced and had non-silent audio buffers.

| Input | Visible changes/s on 9 | Visible changes/s on 25 | Matched markers 9 / 25 | Median audio lag in ms 9 / 25 |
| --- | ---: | ---: | ---: | ---: |
| 1080p60 MP4 | 36.51, 35.99 | 43.56, 46.25 | 22 / 23 | 407 / 397 |
| 1080p60 HLS | 34.58, 35.15 | 46.18, 43.97 | 24 / 24 | 402 / 399.5 |
| 2160p30 MP4 | 27.21, 29.89 | 29.94, 29.43 | 23 / 23 | 353 / 357 |

Window sample rates ranged from 39.5 to 42.7 buffers/s on 9 and 40.9 to 55.9 on 25. The direction of the HLS difference changed from the earlier observation. The measurement shows continuing motion and an unresolved audio offset. Actual decoded and displayed frame rates remain unverified.

### Repeated jumps and network loss

Repeated the [extended seek sequence](#extended-4k-seeks) on the packaged build. Each group ends in one target. It can contain several commands. Server totals include overlapping and canceled requests. They are useful for comparing read-ahead policies on the same file, but do not represent delivered bytes.

After 35 groups on build 25, repeated the paced 4K runs in the same process. As in the [earlier prefetch trials](#high-rate-mp4-prefetch-trial), the pauses apply to a single range response. Times below use the sender's integer-second clock. PSS is in MiB.

| Extra delay | Samples | Median | P95 | Peak | After Stop | Clock at 51 s | Longest tone interval |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 0 s | 51 | 277.6 | 279.5 | 281.8 | 232.0 | 49 s | 2.001 s |
| 3 s | 51 | 272.9 | 280.3 | 280.3 | 241.9 | 49 s | 2.001 s |
| 8 s | 51 | 273.1 | 275.5 | 275.5 | 247.8 | 49 s | 2.001 s |

All nine picture comparisons changed. All three runs produced ten tones each in the sampled 20 seconds. All 147 observations from second 3 onward had the three playback flags. Each Stop cleared them and reset both sender times. These tests allow the player to build its normal reserve before the interruption.

The repeated seek runs used two new guest profiles. The 35-group guest ran before the three paced checks above. The second continued to 70 groups. The first half of the second run is shown separately for a like-for-like comparison with the ten-second prefetch trial.

| Run | Groups advanced | Picture pairs changed | PSS median / P95 / peak (MiB) | USS median (MiB) | Requested (MiB) | PSS after Stop (MiB) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Probe 22 | 35/35 | 5/5 | 279.0 / 307.8 / 311.1 | 252.6 | 881.3 | 251.4 |
| Build 25 A | 35/35 | 5/5 | 274.3 / 298.4 / 301.2 | 245.6 | 671.3 | 238.6 |
| Build 25 B, first half | 35/35 | 5/5 | 279.5 / 302.9 / 307.4 | 251.1 | 671.8 | — |
| Build 25 B, complete | 70/70 | 10/10 | 303.9 / 317.5 / 320.4 | 275.5 | 1,284.9 | 236.2 |

In A the playhead was one second past every target at three seconds. In B the first reading was at the target in five groups and one second beyond it in 65. At five seconds all 105 readings were two or three seconds beyond the final target. All three media flags were present at every three- and five-second check. Both Stops cleared the flags, position and duration. There was no increase in guest full pressure and no matching SDK or lifecycle incident.

In B the ten successive seven-group PSS medians were 238.4, 265.0, 279.5, 290.1, 301.5, 305.9, 311.5, 313.0, 313.6 and 314.9 MiB. Guest availability stayed above 2,080 MiB. The conditional policy reduced requested ranges by about 24% over 35 groups. Its peak memory benefit varied. The longer run slowed its growth but ended high. The readings do not establish a lasting memory bound.

For the combined test, returned to the paced file, sought to 2 s and 12 s and delayed one response by eight seconds as above. A followed the three steady tests. B followed 70 groups. Each response waited the normal rate-dependent time in addition to the outage. Times below are measured from the first server request. Gaps use presentation timestamps for the two-second audio markers.

| Run | Delayed request started | Median interval between prior completions | Polls below three flags after 12 s | Longest tone interval | Clock at 41 s |
| --- | ---: | ---: | ---: | ---: | ---: |
| Probe 22, full reserve | 20.0 s | 101 ms | 3 | 4.849 s | 38 s |
| Probe 24 | 20.4 s | 103 ms | 3 | 4.944 s | 38 s |
| Build 25 A | 22.7 s | 118 ms | 6 | 7.304 s | 34 s |
| Build 25 B | 21.1 s | 106 ms | 4 | 5.733 s | 37 s |

Both release runs recovered without input and both picture pairs changed in each. The longest gaps between server completions before the interruption were 298 and 245 ms. Host and guest throughput varied. The full reserve trial also stalled. A seek followed closely by loss can still interrupt playback on this high-rate input. Marker spacing includes the ordinary two seconds and should not be read as an exact rebuffer duration.

The [repeatable sender check](simulator.md#repeated-4k-seeks) in `10cabef` tests both observed positions, including a frozen clock one second beyond the target. Ran `cast_fixture check-seeks 1` on the second emulator after its interruption run. All seven comparisons passed, including both bursts. The final Stop reset the transport. No matching crash was reported. The separate 35- and 70-group measurements above also include memory, three session flags and picture checks.

### Return focus after guest playback

The first build 25 [same-episode comparison](#paired-guest-procedure) stopped after the ninth Back. The nine opens showed motion, the app was still in the foreground and both media checks after each Back had zero flags. The ninth tree query returned no focused element or recognized labels within the five-second polling budget. The next inspection found the correct episode card. Up and Down worked and there was no matching lifecycle or SDK incident. The available observations cannot distinguish a temporary UI delay from a gap in the automation data. Excluded this partial run from paired measurements.

Kept this process for a separate 11 returns with additional tree queries and input. For each Back, observed the original card, pressed Up to the navigation row and Down to the same card. All 11 opens had moving pictures. All 99 tree responses had children. Focus returned 572–603 ms after Back dispatch, median 594 ms. All 22 further keys moved the highlight correctly, median 48 ms and maximum 65 ms. The three media flags were all clear by the last check each time, median 1.487 s and maximum 1.507 s from dispatch. This interval includes the time to send the Back command. No matching crash or lifecycle incident was found.

Reran the unmodified 20-cycle timing and sampling procedure in another empty profile. Added query timing diagnostics only if a tree query took over 250 ms or returned no focus. The thresholds for success were unchanged. This run showed motion, focus on the first episode and the same process in 20/20 cycles. Both checks at 1.2 and four seconds from Back acknowledgment showed zero flags on all 20 returns. `tools/compare-memory.cjs` found 120 matched intervals with no gaps.

| Build, fresh repeat | Warm PSS | Cycle median | P95 | Peak | Last idle minute | Increase over warm | Cycle USS median | Picture median | P95 | Max |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 25, first complete | 151.92 | 180.88 | 190.08 | 192.23 | 185.82 | +33.89 | 154.89 | 2,339.5 | 2,650 | 2,702 |

Memory is in MiB. Picture timings are in ms. The [two original controls](#same-episode-controls) pooled 40 opens, with a median picture confirmation time of 2,669 ms and P95 of 2,969 ms. Their 96 cycle PSS observations had a median of 181.22 MiB and peak of 191.66 MiB. The initial complete repeat improved the median time and final idle figure. The cycle median barely changed and the highest reading rose slightly. Keep service and scene variation in mind.

### Playback after the complete episode run

Used the intensive cast sequence in the same process after the five idle minutes. This workload includes many more guest image requests than the low-frequency order checks. Among 36 five-second PSS readings, the median was 207.1 MiB, P95 264.1 and maximum 264.2. Guest shared memory peaked at 1,624.6 MiB. Minimum guest availability was 1,181.9 MiB and full pressure stayed constant.

The 1080p60 file paused at 33 s and continued through the seek to 38 s. The MP4 timing windows showed 352 ms median apparent lag before the seek and 336 ms after it. For HLS it was 352 ms. The 4K sample showed motion and sound. The reduced sampling procedure omitted a 4K offset estimate. The 720p and 1080p files each played immediately on both starts. One HTTP 503, one 16 s availability outage and 16 s delay per attempt ended with advancing clocks of 18 s, 29 s and 31 s after 19 s, 36 s and 38 s, respectively. After Stop during a 24 s delay the transport stayed empty through 32 s. No app incident was recorded.

## Additional cast fixes after build 25

### Disconnected video and audio ranges

The fixed seven-group loop passed, but a separate sequence found a stall. On the host, ran the production MP4 reader and pinned MP4Box 0.5.4 over the local 4K file. Used synchronous byte reads, virtual time, and a test source buffer with ranges estimated from the first and last decode timestamps of each append. Checked the media bytes against the original samples. This isolates the demux and read scheduling. It does not emulate Vega decoding.

Used 140 targets, seven per cycle. Start with seed 8498911, update it with `(Math.imul(seed, 1664525) + 1013904223) >>> 0`, then seek to `1 + Math.floor(180 * seed / 2 ** 32) / 4` seconds. Advance four seconds in half-second steps between jumps, with an additional three seconds on the wall clock. On build 25, five initial target checks lacked one track. Four still lacked coverage after the four seconds. The harness advances virtual time even through a missing range, so this count describes buffer coverage, not a recovery rate.

Two conditions caused problems. A target in an earlier range could appear buffered even though the file cursor could only extend a later, disconnected range. In another case audio covered about 20–40 s but video started near 24 s. A jump to 22 s removed the video tail, kept audio, then scheduled zero new byte requests because audio alone met the prefetch goal.

Repeated the [25-target sequence](simulator.md#repeated-4k-seeks) in a fresh build 25 emulator. The first three jumps worked. At the fourth target, all five observations from 2 through 6.15 seconds showed a single session flag and position 32 s. Pictures did not change. A subsequent request for 12.5 s also stayed at 32 s. Stop cleared playback. The repository sender check independently failed on the same fourth group and also cleaned up. No matching crash or pressure increase was recorded.

`a084e31` checks that both tracks contain the target in their last continuous range. For any other jump it waits for both buffers, removes the tails including any range across the target, then refills both tracks. The new host assertion first failed on the retained audio. With the change, 13 unit, 60 client and 16 stress and harness tests passed. In the same 140-target host check, every target and every check four seconds later had both tracks. `d93cefd` adds the fractional and seeded jump sequences to the sender.

Probe 26 was a private AArch64 Release with the sources at `a084e31` and build number 26. VPT verified 14 entries. SHA-256 `64108a2b27453b2f6e2c7f3ad60cec64e03785391d5e30cb8e011add40108235`. The fourth jump now advanced from 32 through 36 s, with 21.25 MiB in requested ranges. The 15th jump to 22 s also advanced. At group 25, returning to 32 s again stalled. No new reads followed the native seek. Only the previous cursor read another 1.75 MiB before the request took effect. PSS median, P95 and peak across the 125 samples were 275.0, 305.6 and 305.8 MiB. It returned to 230.4 MiB five seconds after Stop. In the public command the failure recurred on group four. No matching incident or pressure increase. This change corrected the two offline cases but did not fully resolve the release failure.

### The 67 ms gap before an evicted frame

Probe 27 was an AArch64 diagnostic build from the same application source as 26 with temporary numeric traces for assignments, playback events and source buffer ranges. VPT verified 14 entries. SHA-256 `934b7727f3425a7add7611dda7453c146361c3e65c38c0f76b3b0b355b5b25d3`. The trace code stayed outside the project and release packages.

Repeated 26.5 → 22.5 → 35.5 → 32 s. At 32.000 s the native video range was 32.067–48.100 s and the audio range was 30.507–46.613 s. The old seek check allowed a 100 ms gap before the first buffered frame, so the player skipped the read. The native element remained in seeking at 1.8 s, with ready state 1. Five subsequent transport readings were all 32 s, with no visible motion. A new target of 12.5 s remained pending until Stop.

In a second session the only change in the four targets was 32.100 s instead of 32.000 s. The returned buffer endpoints were identical. This time the decoder completed the seek, reported playing after about 46 ms and reached 33.732 s at 1.8 s. All five playback samples showed three flags. The following seek to 12.5 s also worked. The file's random access point at decode time 32 s has a composition timestamp of 32.0667 s in MP4Box. Asking the demuxer for 32.000 s selects the preceding random access point at about 30.067 s.

`2a42c39` requires the actual position to lie within the last continuous range of each track. The allowance for estimating read-ahead at file start remains separate. Added both boundaries to the regression test. The earlier code failed the 67 ms case. The strict check, 13 unit, 60 client and 16 stress and harness tests passed after the change.

Probe 28 used the source at `2a42c39` with build number 28. The AArch64 Release passed VPT and the 14-entry check. SHA-256 `601d1405886e7a45fd4a23d2cc5e11dddc0a6f6db2173582f1750950e080b9af`. In a fresh guest all 25 jumps restored the three flags and advanced. All 25 picture pairs changed. At both jumps to 32 s, polls showed 32, 33, 34, 35 and 36 s. Requested 20.75 and 14 MiB respectively, including earlier offsets. Stop cleared both times and all flags. No matching incident or full pressure increase. PSS median, P95 and peak across 125 polls were 260.30, 283.87 and 285.44 MiB. USS was 236.13, 259.71 and 261.27 MiB. After five seconds PSS was 236.5 and USS 212.4 MiB. Startup overlapped the end of a host trial. Use the separate fresh comparisons for memory.

### Retained MP4 input on varied jumps

Refined the host buffer model to span the minimum and maximum composition time of each fragment including the last sample duration. Merge neighboring ranges up to 40 ms apart. Check both tracks at the exact target and again four seconds later. The 140-target test then missed 6 and 2 checks respectively on 25, 3 and 0 on 26, and 0 and 0 on 28. These counts differ from the earlier decode-time approximation. The actual simulator exposed the 67 ms case independently.

In MP4Box 0.5.4, using the same source bytes twice can push the usage counter beyond the buffer length. Normal cleanup requires equality. With a fully indexed, non-fragmented MP4 and a known file size, a jump that needs a new read cursor is a safe point to mark the old input through EOF as used and call the library cleanup before calculating the next byte. Leave small working sets, unknown sizes, unindexed or fragmented streams and in-buffer seeks alone.

Compared thresholds using the same file and the composition-time host model. Counted input retained just before reindexing, in MiB. The threshold triggers at a discontinuity, so the observed maximum can exceed it. Requested ranges include repeated input. They do not measure resident memory or network throughput.

| Trigger, MiB | Largest retained input | Total requested | Uncovered targets / four seconds later |
| --- | ---: | ---: | ---: |
| None | 41.89 | 1,689.97 | 0 / 0 |
| 10 | 18.19 | 2,180.83 | 0 / 0 |
| 12 | 16.25 | 2,175.53 | 0 / 0 |
| 16 | 18.50 | 2,109.53 | 0 / 0 |
| 20 | 21.59 | 2,070.00 | 0 / 0 |
| 24 | 25.74 | 2,024.35 | 0 / 0 |

At 16 MiB the test checked 98,858 output samples against the source bytes. On the varied 1080p60 MP4 the peak fell from 16.88 to 16.13 MiB and requests rose from 750.01 to 852.50 MiB. The 720p run stayed at 7.50 and 216.77 MiB, and 70 fixed 4K jumps stayed at 9.25 and 1,137.35 MiB. In each case both tracks covered all checked positions. The unit test uses the pinned parser, including overcounted ranges and a new read after cleanup.

Probe 29 added this 16 MiB trial to the source at `2a42c39`. Host type checks passed with the same 44 dependency diagnostics. Passed 13 unit, 61 client and 16 stress and harness tests. The AArch64 Release passed VPT and the 14-entry check. SHA-256 `eb24122b56dcc9c3cc46b15c5210929c8b3a43003044d7a8ac12ea1aeca783d6`. Next compare the 140-target inputs in fresh guest profiles.

Added [an optional FFmpeg integration test](simulator.md#offline-mp4-integration) for the same varied workload. Using existing fixtures, the old build 25 reader failed for all three files at the fourth target (22 s). The probe 28 and 29 readers passed all three. Regenerated the fixtures with `node --require ./tools/register.cjs --test tools/mp4-seeks.test.cjs` on the trial reader. The sample counts were 130,544 for 720p, 172,826 for 1080p60 and 98,858 for 4K. Inputs matched the table above. Local Prettier and `npm run test:soak` passed (16/16). This optional integration test is separate from the default container checks.

### Longer varied cast control

Used a fresh emulator per build and the same 140 targets as `cast_fixture check-seeks varied`. For the instrumented runs, sent a jump every seven seconds measured from the previous acknowledgment. Read flags, process, PSS, USS and transport at 2, 3, 4, 5 and 6.15 seconds. A clock pass requires three flags and a playing clock at the last check, more than one and less than eight seconds beyond the target and later than the second check. Compared guest pictures at 4 and 6.15 seconds every seventh jump starting at group five. The clock and picture checks are independent.

On probe 28, all 83 completed groups passed the clock condition. Of 12 picture pairs, the first nine changed. The pictures were identical in groups 68, 75 and 82, even with advancing clocks. Additional guest images showed different numbered frames after new jumps. During a separate 12-second window observation the locked host returned audio buffers but no screen samples, so the host capture could not verify motion. At group 84, the sender timed out and Stop failed. The SDK and lifecycle reports recorded one `AppNotResponding` in the JS thread. The sampled stack included waits and both native Vega player libraries. It does not identify the JavaScript call or root cause. No low-memory kill, background reclamation or segmentation fault was reported.

For the 415 completed samples, PSS median, P95 and peak were 301.25, 329.46 and 334.50 MiB. USS was 272.90, 301.11 and 306.15 MiB. Guest availability stayed above 2,001 MiB. Full pressure was unchanged through the last completed group. Next compare the same targets with the 16 MiB input cleanup and check progress and pictures separately.

### Cache trial and frozen pictures

On probe 29 all 140 clocks passed. The last twelve of the twenty picture pairs were identical, starting at group 61. At group 67, after asking for 42.75 s, the transport reported 44 and then 46 s. The on-screen controls disappeared between guest captures, but both still displayed source frame 1,281. A changing timer alone would have missed the frozen video. No matching incident on this boot. The guest had at least 1,823 MiB available and no increase in full pressure. Filtered media event counts added after startup included late frames during moving and stationary pictures. Those counts alone could not classify a freeze.

| First 83 completed jumps, 415 polls | PSS median / P95 / high | USS median / P95 / high | Three flags at 2 / 3 / 4 s | Moving pairs | Requested MiB |
| --- | ---: | ---: | ---: | ---: | ---: |
| 28 | 301.25 / 329.46 / 334.50 | 272.90 / 301.11 / 306.15 | 65 / 80 / 83 | 9/12 | 1,331.73 |
| 29 with input cleanup | 304.79 / 324.48 / 330.52 | 277.28 / 296.98 / 303.02 | 58 / 80 / 83 | 8/12 | 1,610.48 |

Across all 700 polls in 29, PSS was 318.64 / 337.71 / 339.83 MiB and USS was 291.16 / 310.20 / 312.32. PSS settled at 268.5 MiB after Stop. Requested 2,603.96 MiB. A new session in the **same process** on the same 4K file showed moving pictures when starting from zero and after jumping to 42.75 and 5 s. PSS after the second Stop was 256.5 MiB. Both Stops cleared transport and flags.

Removed the 16 MiB trial. The first 83 jumps requested 20.9% more data, median PSS was slightly higher and the picture problem remained. The host test still reports retained input. Next inspect native frame counts and buffer coverage during a longer session before choosing a recovery action.

### Native delay during a longer seek session

Probe 30 used the application at `9da782e` (same reader as 28) with private frame and range counters. Its AArch64 Release passed the type gate, VPT and the 14-entry check. SHA-256 `66657a6e2dfd3b2ae47a9ab624d73287130ff708eee569562fb5c86431e5253b`. Traces sampled source timestamps, seek events, both buffers, bytes, fragment counts and video quality counters. No source URLs, content, identities or diagnostic code are part of the release.

All 89 clock comparisons passed. The first eleven picture pairs changed. Both pairs at groups 82 and 89 stayed still. PSS median, P95 and maximum in 445 observations were 319.13, 342.38 and 347.48 MiB. USS was 291.14, 314.40 and 319.49 MiB. There was no rise in full pressure or matching lifecycle or SDK incident. Availability stayed above 1,983 MiB.

- From immediately before setting native time to the `seeking` callback, all 81 initial jumps took 1–153 ms. The next eight took 1,088–1,135 ms. The callback announcing `seeked` on the latter jumps arrived after 1,133–1,245 ms. These intervals include dispatch. They cannot time the setter in isolation.
- At group 82, the last regular sample reached 43.937 s with video from 38.067 to 49.700 s and audio covering 38.059 to 48.640 s. The video counter stayed between 197 and 198 after the seek. The visible frame did not advance in the picture comparison. At group 83, even a reuse of the current buffer took more than one second. The drop counter still reported zero. Neither counter establishes presented fps.
- At group 89, extended observation found two flags and a frozen 27-second position. Pause then Play did not restore motion. A jump to 5 s left the sender reporting paused. Stop exceeded the four-second request timeout. A later check had both times and all flags cleared, Popular visible and PSS 269.6 MiB. No new process was launched by the test. This sequence differs from 28, which had a recorded application hang.

Next compare 1080p60 and test a fresh decoder on a new out-of-buffer jump after extensive high-resolution seeking. Check sender intent while old media is releasing.

Ran the same diagnostic build on a fresh emulator with the 1080p60 fixture and unchanged targets. The first 50 jumps advanced and all seven picture pairs changed. Time to the native `seeking` event was 0–138 ms, median 100.5. The reader counted 38 discontinuities. On jump 51, from 6 to 37 s in the sequence, callback latency reached 3,453 ms. The clock stayed at 37 s and the flags dropped to zero. Jump 52 to 33 s did not reach the decoder. Stop cleared transport. Neither the lifecycle history nor the SDK export showed an app incident. The 260 samples gave PSS 206.76 / 223.64 / 224.84 MiB and USS 180.30 / 197.12 / 198.33 MiB. PSS was 203.7 MiB after five seconds. Minimum guest availability was about 2,565 MiB with no full pressure increase.

Based on these observations, tested renewal for local MP4 at all resolutions. The 32-discontinuity trial leaves steady playback alone and keeps a seek that can reuse the last continuous range. At a subsequent miss it replaces the player as part of seeking. This threshold is an engineering margin below 38 discontinuities, the earliest observed preceding count. The simulator measurements do not establish a device limit.

The new sender test initially assigned 39 s to the old decoder. With renewal enabled, a burst returning to an in-buffer position keeps the old player. Another burst during a pending release reaches the new player at the newest position, 12.5 s, still paused. Only one native owner is active. The integration test initially missed the lower-resolution guard. After removing the 4K restriction, strict host checks, 13 unit, 61 client, 16 stress and harness, and three FFmpeg tests on the previously generated fixtures passed.

### Renewal during repeated MP4 jumps

Probe 31 used the same application source as 30 without diagnostic traces, plus the 32-discontinuity change. AArch64 Release SHA-256 `071d58305673673193ad8fa3abf43fb2b30a070af066859add6ecbfd93dbff05`. Passed the type gate, VPT and all 14 entry checks. [The sender](simulator.md#repeated-4k-seeks) now accepts the three MP4 fixture paths (`e5fed43`). The harness suite passed all 16 tests, including equality of all three target sequences.

The 1080p60 run completed in a fresh guest. All 140 clocks advanced. All 20 picture pairs changed. The first 52 jumps passed all checks, including the two that failed on 30. Filtered app events recorded native initialization during group 44. The first probe at two seconds already saw three flags. The available event stream omitted some other expected messages, so its counts are lower bounds.

Group 57 moved from 20 to 24 s but the final poll caught one flag and PAUSED_PLAYBACK. The observer received a pause followed 0.809 s later by playing, before the next seek. This is a missed check and spontaneous recovery. Count 139/140 for the combined criterion. The other 699 polls reported all flags. No matched lifecycle or SDK incident. Both flags and transport cleared on Stop. Guest availability stayed above 2,318 MiB without new full pressure time.

| 1080p60 run | N | PSS median / P95 / high | USS median / P95 / high | Requested MiB | PSS five seconds after Stop |
| --- | ---: | ---: | ---: | ---: | ---: |
| 30, stopped after 52 | 260 | 206.76 / 223.64 / 224.84 | 180.30 / 197.12 / 198.33 | 372.65 | 203.7 |
| 31, first 52 | 260 | 206.84 / 221.38 / 222.03 | 179.11 / 193.66 / 194.31 | 410.58 | — |
| 31, all 140 | 700 | 215.90 / 224.62 / 228.54 | 188.18 / 196.91 / 200.83 | 1,091.24 | 193.8 |

Probe 30 included instrumentation and lost the last two seeks. Its smaller request total includes the period when playback had already stopped. The sampled peaks in the shared interval were close. The extended observation does not establish a general memory saving. Next compare moving pictures and clock behavior on the 4K file.

On the 4K file, probe 31 passed 140/140 clock and session checks. All twenty picture pairs changed, including every previously frozen group. The process stayed in the foreground, flags were clear after Stop and both sender times returned to zero. The guest had no increase in full pressure or matching incident. At group 117 filtered initialization events coincided with a drop in PSS. The first probe had one flag, and by three seconds all three were present. The clock advanced from 13 to 17 s across the five checks.

| 4K varied | N | PSS median / P95 / high | USS median / P95 / high | Motion | Flags at 2 / 3 / 4 s | Requested MiB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 28, first 83 | 415 | 301.25 / 329.46 / 334.50 | 272.90 / 301.11 / 306.15 | 9/12 | 65 / 80 / 83 | 1,331.73 |
| 31, first 83 | 415 | 284.10 / 309.74 / 311.80 | 255.69 / 281.32 / 283.38 | 12/12 | 78 / 83 / 83 | 1,559.25 |
| 31, all 140 | 700 | 300.97 / 324.50 / 333.39 | 272.52 / 296.05 / 304.94 | 20/20 | 130 / 140 / 140 | 2,461.61 |

The first 83 groups requested 17.1% more bytes. The new session has to read its index and replace earlier input, and playback did more work. After 140, PSS fell to 263.7 MiB and USS to 235.3 MiB five seconds after Stop. Application memory alone misses a second observation. Guest `Shmem` went from 513 to 986 MiB during the session. It rose by about 64 and 111 MiB at groups 40 and 117, then fell to about 415 MiB after Stop. Frame capture also uses shared memory. Guest availability reached 1,584.1 MiB before Stop. Next repeat decoder replacement more often without intervening screenshots and test explicit surface detachment.

### Surface lifetime during repeated decoder changes

Used accelerated AArch64 trials only. Reduced the renewal threshold in an isolated copy of 31 from 32 to four discontinuities. The fixture is the same 56 s 4K MP4. Start in a fresh guest. Wait five seconds, then seek to 34, 6, 38 and 10 seconds ten times, followed by 34 s once more. Leave 5.5 s after each acknowledgment. Check the transport, flags, process, PSS, USS and guest memory at 2.4 and 4.6 s. Collect 82 readings and check the last picture pair only after memory sampling. This avoids the effect of repeated screenshots. Check transport on Stop and memory after about five and twenty seconds. Count a pass when the second position is later than the first, in bounds with three flags and a playing state.

- Probe 32 kept the same TV surface. AArch64 SHA-256 `9590d30b78cce1a362f20ab1bbe5b37f4f41fedab45f7cd10a062f5629c73c28`.
- Probe 33 additionally cleared the previous native surface handle on renewal. AArch64 SHA-256 `f485edb5b0be9b4f36562ed0ae75958f788c8a6f29a0037f48082a9c141bba6e`.
- Probe 34 replaced the video surface along with the decoder. AArch64 SHA-256 `fa69bc45ff98de732c79d2bbabf7bdb07ee9cda17aa62a20ffe13b94a46f080a`.

All three trial packages passed the strict application gate, VPT and the 14-entry check. Ran 32, 33, 34, 34 and 32 in that order. Each row below contains 82 samples. Values are MiB. The final two columns are from a single sample about twenty seconds after Stop.

| Trial | PSS median / P95 / high | USS median / P95 / high | Guest Shmem median / P95 / high | Min available | Final PSS | Final Shmem |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 32 A | 258.8 / 277.2 / 280.7 | 230.6 / 249.1 / 252.6 | 577.8 / 633.0 / 633.8 | 2,083.1 | 250.0 | 112.7 |
| 33 | 262.2 / 286.2 / 291.5 | 234.2 / 258.1 / 263.5 | 549.2 / 585.3 / 609.6 | 2,145.2 | 252.7 | 113.9 |
| 34 A | 256.4 / 272.3 / 275.4 | 228.2 / 244.1 / 247.2 | 514.1 / 515.2 / 515.4 | 2,225.7 | 235.1 | 112.9 |
| 34 B | 277.2 / 296.5 / 299.7 | 248.7 / 268.0 / 271.2 | 513.8 / 515.1 / 515.3 | 2,191.1 | 278.6 | 112.9 |
| 32 B | 255.4 / 283.6 / 287.7 | 228.1 / 256.3 / 260.4 | 585.8 / 620.8 / 621.9 | 2,078.4 | 240.9 | 113.1 |

Every run passed all 41 jumps, showed motion in the final pair and cleared both clocks and all flags on Stop. Probe 33 had three flags at 39/41 of the 2.4 s checks. The other runs had three at all 41 checks. No matched lifecycle or SDK incident or increase in full memory pressure.

The peak of guest shared memory fell by 118.4 and 106.6 MiB with a new surface. This is a guest-wide reading. Do not add it to process PSS. The first run also had lower PSS, but this did not repeat. In the second run PSS at exit was 37.7 MiB higher than the second control. Retain the surface change to prevent shared memory growth during repeated renewals. Keep the release threshold at 32 and check it separately over a full-length session.

The client tests caught the original reused view and then a stale handle bound to the new player before its surface arrived. Invalidate the handle and ready flag before remount. Cover both initialization orders, an old destroy callback, one native owner, the latest sender position and a paused replacement. Host checks passed 13 unit, 62 client, 16 stress and harness and three MP4 integration tests on existing media. The strict application gate still reported the same 44 dependency diagnostics.

## Release regression · 1.0.1 build 35

Application source `ea358ac274fd09abf35f2f452e1bb4b082c1f6c4`. The release includes `2a42c39` for the range boundary, `114d4ff` for the decoder and `7c8e50a` for the surface. It uses 32 discontinuities. No diagnostic counters, test media or reduced thresholds are included.

On 2026-12-29, used the same Apple Silicon host, SDK 2.0.15159, Node 22 build container, Amazon Shaka 4.16.13-r1.2 and ABI checks as build 19. Ran both [Docker build commands](#interim-regression--101-build-19) on a clean Git archive, ARMv7 first. Both passed strict application checks, VPT, the 14 package entries, licensing, ABI and the internal digest table. Verified both copies in `dist/` with `shasum -a 256 -c`. The SDK compatibility warnings for AsyncStorage and W3C Media remain. No physical device was connected or installed.

| Local package | Bytes | Change from build 9 | SHA-256 |
| --- | ---: | ---: | --- |
| `bilibili-vega-1.0.1-35-armv7.vpkg` | 1,987,793 | +25,853 | `dd64eb1e1d194f013c378ad5f7445891a5880a1b9e185708c63ded3431f19140` |
| `bilibili-vega-1.0.1-35-aarch64.vpkg` | 2,028,832 | +25,598 | `2ced4dc772137dfe0670435b328b978456f92740ec4c285ad7bea357cf7566f1` |

Regenerated all three files with `node --require ./tools/register.cjs --test tools/mp4-seeks.test.cjs`. Passed 3/3 with 130,544, 173,780 and 102,233 sample comparisons at 720p30, 1080p60 and 2160p30. These are host parser checks. The simulator exercises decoder renewal and actual presentation separately.

### Intermittent focus observation

The first build 35 guest failed at the fifteenth Back in the [paired episode run](#paired-guest-procedure). The first 15 opens showed motion and 14/15 returns passed the focus check. From 1.256 to 6.268 seconds after the fifteenth Back acknowledgment, no focused node appeared. A second query at 6.347 s returned 19 children and no focused element. Both media samples showed zero flags. The app stayed in the foreground and the next manual check showed the correct card. No matching lifecycle or SDK incident. Excluded this partial run from the paired memory table. Build 25 had a [similar missed check](#return-focus-after-guest-playback).

In the same process, ran 18 further opens and returns with extra focus queries and an Up and Down pair after each exit. All 155 trees had children. The correct episode regained focus on every Back. Median, P95 and maximum were 608.5, 636 and 636 ms from dispatch. All media flags cleared in 1,466.5, 1,603 and 1,603 ms respectively. The 36 direction keys reached the expected bounds in 51.5, 72 and 78 ms. Fifteen of the 18 picture pairs passed the usual motion cutoff. The other three changed slightly (0.52–0.65 on the 0–255 grayscale scale). No recorded media cleanup timeout, matching incident or increase in full memory pressure. These diagnostic trials cannot establish what was on screen during the original missed check.

For subsequent paired trials keep the original five-second focus budget. When a tree query finds no focus at 1.2 seconds, also compare a screenshot with the grid before opening the player and log the difference and session flags. Never retain the images in the report. A failed return remains a failure even if the layout becomes readable later.

### Same episode before and after

Compared build 9 with two complete fresh guests on build 35 using the [same public episode](#paired-guest-procedure). Each run contributed 12 warm, 48 cycle and 60 idle samples to `tools/compare-memory.cjs`. No missing intervals, changes of process or elevated swap or DRM readings. In both new runs all 20 opens showed picture changes. All 20 exits returned to the original card. The extra missing-focus check did not fire. No flags remained at either of the two checks after each exit. Keep the [earlier missed check](#intermittent-focus-observation) in the reliability record.

| Run | PSS warm | Cycle median / P95 / high | End | End − warm | Cycle USS median | Picture median / P95 / high in ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 9 A | 151.01 | 180.87 / 190.90 / 191.52 | 190.76 | +39.75 | 155.01 | 2,675 / 2,723 / 2,746 |
| 9 B | 150.43 | 181.93 / 191.16 / 191.66 | 191.64 | +41.20 | 155.95 | 2,624.5 / 2,993 / 3,265 |
| 35 A | 143.95 | 174.10 / 183.81 / 184.06 | 183.38 | +39.43 | 149.68 | 2,321.5 / 2,658 / 2,678 |
| 35 B | 149.54 | 182.78 / 193.26 / 194.09 | 193.92 | +44.38 | 156.87 | 2,622 / 3,075 / 3,336 |

For 40 opens per build, the pooled picture median fell from 2,669 to 2,354 ms. P95 went from 2,969 to 2,959 ms and the slowest observation rose from 3,265 to 3,336 ms. These are observations from key dispatch through picture confirmation. Network response, polling, the corrected resume point and the scene affect timing.

| Metric, MiB | N per build | PSS 9 median / P95 / high | PSS 35 median / P95 / high | USS median 9 → 35 |
| --- | ---: | ---: | ---: | ---: |
| Warm | 24 | 150.72 / 151.01 / 151.01 | 146.74 / 149.54 / 149.54 | 124.84 → 121.65 |
| Open and exit | 96 | 181.22 / 191.16 / 191.66 | 177.18 / 193.18 / 194.09 | 155.30 → 151.51 |
| Five minutes idle | 120 | 191.20 / 191.64 / 191.66 | 188.65 / 193.92 / 193.93 | 165.29 → 163.50 |
| Final idle minute | 24 | 191.20 / 191.64 / 191.64 | 188.65 / 193.92 / 193.92 | 165.28 → 163.49 |

The first new guest started lower. The second finished 44.38 MiB above its warm minute, exceeding both controls. The last minute stayed flat in each new guest. These runs show no consistent saving in retained memory. The highest new cycle reading rose by 2.43 MiB.

### Interruption after repeated viewing

Followed run 35 A with the synthetic cast scenarios in the same process. During 36 five-second readings the main PSS median was 209.3 MiB, P95 258.6 and high 258.6. The intensive screenshot procedure raised guest shared memory to 1,624.8 MiB. Minimum available memory was 1,184.6 MiB. No new full pressure or matching incident.

- The 1080p60 file paused at 32 s, resumed, sought to 38 and reached 53 s. The 4K source progressed from 6 to 47 s with 19 audible markers. HLS reached natural completion at 56 s and released the flags. Rapid same-file restarts succeeded for both 720p30 and 1080p60. All four starts reached 2 s. Each Stop cleared the session and times.
- The numbered frame method gave median apparent audio offsets of 349 ms over 12 markers before seeking, 338 ms over seven after seeking and 339 ms over 14 on HLS. This observation still includes the simulator and capture path. No 4K offset was calculated here.

| HLS condition | Wall time | Build 9 A / B final position | Build 35 A final position | Playback on 35 |
| --- | ---: | ---: | ---: | --- |
| One HTTP 503 | 19 s | 18 / 18 s | 19 s | Playing |
| A 16 s outage | 36 s | 29 / 29 s | 29 s | Playing |
| Every request for one segment delayed by 16 s | 38 s | 9 / 9 s | 31 s | Playing, first sample beyond 9 s at 17 s |
| Stop at 13 s during a 24 s delay | 32 s | 9 / 9 s | 0 s | Empty transport and zero times for the last 20 samples |

Both controls stopped advancing on the repeated delay. On the last row the older transport was already empty but retained a stale position and duration. These tests use generated HLS on a local connection. They do not imply availability of any Bilibili room.

### Home during a public stream

On build 35 after paired run B, confirmed a Back canceled preview (48 s before, 51 s after), then committed a jump to 91 s and reopened from the same card at 99 s after the picture check. The episode duration stayed at 305 s. Two picture checks outside the timed run took 4,405 and 7,535 ms. Guest startup can be substantially slower than the table suggests.

After that, all eight episode returns waited for confirmation. Six confirmations returned to the same episode and advanced by 3–5 seconds from the measured pre-Home clocks. Four of the six image pairs exceeded the usual 0.7 motion cutoff. Two changed by 0.34 and 0.14. Both canceled returns led to a grid with zero playback flags. The elapsed time to the prompt after an intentional background process termination was 1.49 s. The other seven stayed in the process and showed the prompt in 0.13–0.37 s. Three additional Homes dispatched 0.65, 1.13 and 1.60 s into a Popular video load all returned with a prompt and canceled to the original grid. On 9, five active and one paused episode or video returns had instead lost the prompt after process death.

The live sequence used recommended rooms in the same guest with one intentional termination in the background. It included an extra 60 s background stay and two sets of seven transitions. The return time for active playback is from launch dispatch to a full-screen player and all three flags. For paused playback it ends when the prompt is readable. PSS is the main container in MiB. The last background sample was near 5.6 s except in the extended visit. The time to clear the flags includes the sparse intervals in the measurement.

| Scenario | N | Return median / P95 / high in s | Flag clearance median / high in s | Pre-Home PSS median / P95 / high | Last background PSS median / P95 / high |
| --- | ---: | ---: | ---: | ---: | ---: |
| Episode sequence including cold return | 8 | 0.155 / 1.49 / 1.49 | 1.86 / 1.88 | 186.95 / 189.9 / 189.9 | 182.1 / 186.1 / 186.1 |
| Active live, warm | 16 | 3.095 / 5.27 / 5.27 | 0.65 / 1.86 | 189.3 / 198.2 / 198.2 | 174.25 / 184.8 / 184.8 |
| Active live, cold | 1 | 3.14 / 3.14 / 3.14 | 0.65 / 0.65 | 192.8 / 192.8 / 192.8 | 184.4 / 184.4 / 184.4 |
| Paused live | 4 | 0.30 / 0.44 / 0.44 | 1.88 / 1.90 | 188.2 / 194.5 / 194.5 | 172.75 / 184.3 / 184.3 |

All 17 active returns recovered automatically. All four paused ones prompted. Three confirmations showed motion and one cancel returned to the library. The minute away ended with a 3.96 s reconnect. No matching crash, ANR, reclamation or memory kill appeared in the lifecycle or incident checks. The original live guest had measured 211.4 MiB in the background on different content and after a different workload. The table cannot establish a matched improvement for that scenario.

Two adapter cleanup timeouts were counted in the first six live transitions. The two slowest active returns took 5.21 and 5.27 s. The subsequent two seven-transition tests all passed on screen. Their filtered system event streams were incomplete and cannot exclude timeouts or establish a relationship with startup latency. On the previously slow room the Retry control appeared at 35.629 and 32.543 s including input and UI polling. Neither load played video. The two attempts left zero flags, the Back action restored the original card and one adapter cleanup timeout was counted.

### Isolating two types of slow teardown

Private AArch64 builds from `ea358ac` recorded elapsed times for player events. The labels and forced transitions were confined to disposable source copies. No account, signed address, SDK logs, report contents or private package is included here. Build 36 used the stock media libraries. Its SHA-256 was `e787fd2ae3c6c4b0abdf9d7e6b3eb84af468564a11481a91f206cbf28e8a5f6f`.

- On the slow room, Retry appeared after 35.607 and 31.142 s. In one attempt the adapter began closing 3.756 s after starting the load. Its four-second guard expired and the adapter finished about 5.21 s after the close request. A retry waited 751 ms on the previous teardown. In `5d09f44` initial live playlist requests account for the remaining per-line and total budgets, retry backoff and a 250 ms margin. After startup the normal request limits apply. Segment requests and cast playback keep their own limits. The new regression failed before the change. Host type checking and 13 + 62 + 16 tests passed afterward.
- On a playing room, the ninth of ten background transitions coincided with an updating source buffer. Adapter cleanup reached the guard at 4.001 s. After foregrounding, the player reported playback in 776 ms. The other nine adapters finished in 1–4 ms. Eleven of twelve additional transitions yielded a readable sequence, all idle. An experimental Shaka build that canceled queues on source closure had eight readable idle sequences in ten returns. These live trials were insufficient to test the change.
- For an adversarial test, a temporary hook triggered the same release entry point after appending to a buffer that was still updating. It then requested a new player for the same generated 1080p60 HLS stream. This runs in the foreground and does not represent the probability of a real Home press. With stock Shaka, four busy transitions were captured, three hit the four-second guard and the process became unresponsive on the next interruption. With the queue change, the first attempt also became unresponsive. After a relaunch, the native media library aborted during teardown. The last observed SDK event was entry into synchronous native release. This identifies an ordering hazard without proving which native instruction blocked. Neither report indicated a low-memory kill. The queue change was discarded.
- `aa4c7c3` distinguishes native aborts in the anonymous incident counter. The new fixture first failed, then all six memory-tool tests passed. Replaying the second guest's local headers counted one ANR, one SIGABRT and no other causes.

| Diagnostic build | Variation | SHA-256 |
| --- | --- | --- |
| 37 | Trial queue cancellation | `18cb92c22d0fbd72b599b733c50cd084782a9b5e6df660fdd919e99b90f1bffc` |
| 38 | Forced overlap, stock | `e05761169b40f117d48bd8c01d7168701b184cd4388ada13b68bdfe3f85e1407` |
| 39 | Forced overlap, queue cancellation | `f30b806693f13cad0257ab609653271b70c5db1324e68ec49178c5bb95dea9e8` |

Next check the order of native and adapter release while a write is in progress, then repeat real background transitions and long sessions on an uninstrumented release.

### Interrupting an active buffer

The following diagnostic AArch64 builds passed strict checks, VPT and the package entry check. The hook ran in a temporary checkout and was absent from the release sources. The forced foreground loop times the sequence from calling the background release function to requesting the next native initialization. An extra delay between detecting a successful return and the next transition is part of the observer.

| Build | Sources and variation | SHA-256 |
| --- | --- | --- |
| 40 | `ea358ac`, abort the active buffer directly | `edcc50dcf4259531cd803eda0b4b42ed1d0485fe1b24d861bcbc8c57c2da66c8` |
| 41 | `ea358ac`, preserve the busy source through adapter destruction | `8b8255fd6705be3f601da5c8d0360ef470cf82fb4f8d7338a3eee9646efbf46d` |
| 42 | `b0c5aee`, force overlap on HLS and MP4 | `b5c103fa379bd34ec111732c16376cb63bbc25cde7d529755d7799551e918a84` |
| 43 | `b0c5aee`, hold a live segment until the Home callback | `ac7afbf0437a6b3d2d0df573270fc1363c380f99f19c465baa2c3571a58aa3c5` |
| 44 | `a906cce`, repeat HLS and MP4 interruptions | `0a98cd39fa67ed334221ae8e38cd5187b787c1256ab1caf5a5f614009f0a94cc` |
| 45 | `a906cce`, arm the live segment after startup | `0fde46c0f2c59f2b387828034612668f585f1543aeb5955172dd9dd2e213404d` |

- On 40 all six HLS closes timed out. The next native initialization started after 4,061–4,251 ms. The observer detected playback after all six interruptions at 27.97 s. On 41 all six adapter closes finished within 45 ms and the next initialization started after 45–209 ms. The observer detected playback at 2.37 s. The subsequent twelve real Home presses all retained the app process. Eleven active returns resumed and the paused one prompted. All twelve buffers were idle at the transition. No matching incident for 40 or 41.
- On 42 all six interrupted HLS adapters closed in 3–18 ms from the release trigger. The next native initialization started within 523 ms. The six 1080p60 MP4 closes took 112–287 ms. Both streams ended the loop with motion and advancing times. On switching to 4K the sender connection failed after three complete interruptions. The guest recorded one ANR with a native W3C Media wait. MP4 teardown still detached the MediaSource immediately even when the outer player deferred destruction.
- `a906cce` cancels read-ahead, stops feeding the tracks and waits for the last updates before detaching an MP4. Missing completion events have a 500 ms bound. The new regressions failed first. The host then passed the type gate and 13 + 65 + 16 cases with zero skips.
- On 43 a temporary hook held an incoming live segment for up to 6.5 s and submitted it just before the real Home handler. The first three interrupted adapters closed within 50 ms. In the fourth, native updating returned true on submission and false when checked during teardown. The adapter timed out at the new 750 ms guard. On the fifth transition Vega reclaimed the process. The room reopened automatically in 4.52 s. These early holds could starve the next player, so the foreground flag alone was insufficient to verify continued motion. Repeat after startup with an independent picture check.

On 44, one process ran eight groups of six forced interruptions. Source order was HLS, 1080p60 MP4, 4K twice, 1080p60 MP4, 4K twice and HLS. All 48 return cycles completed with zero release timeouts. Each group ended with an advancing clock, then an empty transport, zero times and zero flags after Stop. Seven of eight picture pairs exceeded 0.7 grayscale units. The final 4K sample was 0.61. No matching incidents. The 24 4K returns took 127–217 ms from triggering the interruption to the next native initialization. After the four 4K groups the settled PSS was 224.5, 248.0, 264.6 and 271.3 MiB. The last HLS Stop left 247.1 MiB. This intensive test immediately restarts inside the same player view and instruments every restart. Check natural exits and long seek runs independently on the release build.

### Synchronous release and source closure

After the first eight seconds of playback on 45, held the next incoming live segment briefly, sent a real Home press and submitted the segment at the start of the background handler. All three returns had motion. The third took 3.12 s and was a new process with a `ReclaimMediaResource` report. This reproduces the risk of deferring native work until after an awaited operation. [Vega crash guidance](https://developer.amazon.com/docs/vega/2.0/acr-summary-report)

Build 46 sampled the write state before removing the surface and reduced the background adapter deadline to 160 ms. AArch64 SHA-256 `f0b127d0ea434294fb717f96f14e6a67b951db5231e474d52129e7c449f24dfb`. The interrupted diagnostic build had produced both the archive and checksum. Rechecked the digest and launched a new guest. All nine Home trials kept the process, resumed in 1.59–1.94 s and had motion. Eight held an active write at teardown. In the remaining trial the native updating flag had already cleared, the adapter still timed out, and flag clearance took 1.86 s. In another trial a single flag persisted through the last sample at 5.59 s. No matching incident. Shortening the guard alone was insufficient.

Build 47 combined aborting outstanding writes with canceling the pending Shaka queue entries when the source closed. AArch64 SHA-256 `81d8ed9056c41ad269ad7fd0b99fefe5996062fd8e6ee68806766742b96b4c06`. The two previous trials that made each change in isolation had failed. On 47 nine groups of six forced interruptions included 30 HLS, six 1080p60 MP4 and 18 4K MP4. All 54 synchronous releases reported success and zero adapter timeouts. All 30 Shaka destruction promises resolved. Reinitialization began after 60–1,210 ms. After each group the time advanced and Stop cleared all flags, position and duration. One of nine image pairs had 0.61 mean grayscale change. The other eight exceeded 0.7. PSS after the final HLS Stop was 267.2 MiB. Retention in these rapid in-view restarts still merits separate measurement.

`a8e8015` pins the file digest for the local build adaptation, compiles the tested function with Shaka and declares the change in the notices. `10e70e3` aborts only updating buffers, rechecks them after abort and preserves asynchronous release when abort fails. The new two-track and queue-close tests failed before implementation. After the changes `npm run prebuild` included the notice, and the host passed strict checks and 13 + 67 + 17 tests with zero skips.

With real Home input on 47, the first live room resumed in 4.25 s. The following attempt did not reach the injection point within 40 s, so it had no Home event. Playback recovered later. In another room all nine interruptions were made while the native buffer was updating. All nine retained the process and resumed with picture changes. Full-screen flags returned in 2.14–2.75 s. Cleanup took 124–1,169 ms from the background event. All ten completed transitions had a successful synchronous release and no adapter timeout. The SDK incident check found zero matches. The test forces a race and can change stall and startup timing. Use the unmodified release for performance measurements.

### Confirmation with both changes

Added only timing and interruption hooks to a private copy of `10e70e3`. The resulting AArch64 build 48 passed the strict gate and package verification. SHA-256 `7d3af2845914226ee337348a97a1e5141e7313d184b14d0d5c94103b300cb710`. The same process ran the following two sequences.

- Repeated the six-interruption loop on HLS twice, 1080p60 MP4 once, 4K MP4 four times, then HLS twice. All 54 synchronous releases succeeded. The new check found a write in flight on 51 and successfully aborted it on each. The three others were idle by that check. All 24 Shaka destructions completed. No adapter timeouts. A new native initialization began after 37–355 ms. All nine groups ended with progress, motion above 0.7 and a clean Stop. The observer sampled up to 315.0 MiB of main PSS in the fourth 4K loop and 274.1 MiB after the last HLS Stop.
- Ten real Home presses on a public stream all returned in the same process with three flags and moving pictures. Nine interrupted a pending write at the teardown check. On the tenth the append was still pending when submitted but had completed by teardown. All ten synchronous releases and all ten adapter closes succeeded. Cleanup took 115–1,163 ms, and the first read with no flags came after 0.48–1.86 s. Return to full-screen flags took 1.07–1.65 s. No matching crash, ANR, media reclamation or memory kill. A Docker build ran on the host during part of this diagnostic. Do not use these timings to compare normal release speed.

## Release regression · 1.0.1 build 50

Packaged commit `94cfd07502b8566cbd76c7af92facdf1fe5d2973` without the timing and fault hooks. Used a clean Git archive on Apple Silicon and the same SDK 2.0.15159. Ran `docker compose run --build --rm -T build sh docker/build.sh`, then the same command with `-e VEGA_TARGET=aarch64` before `build`. Both passed the application type gate with the same 44 vendor diagnostics, manifest, VPT, native ABI and 14-entry checks. Rechecked each digest with `shasum -a 256 -c` on the host.

| Target | Package in dist | Bytes | SHA-256 |
| --- | --- | ---: | --- |
| ARMv7 | `bilibili-vega-1.0.1-50-armv7.vpkg` | 1,990,658 | `3d0a0c88cc45b1ff320e5161bfa0d2779ffb878b8a66a079677ca4a5c625a501` |
| AArch64 | `bilibili-vega-1.0.1-50-aarch64.vpkg` | 2,031,861 | `93585b55e900758d51b53fe37333bc5d8da20d39e85e6c05e544cdabb2c4584b` |

Only the AArch64 package goes to newly created virtual devices after confirming the app is absent. No hardware installation. Next repeat the paired episode measurements and the interruption, input and endurance checks on this binary.

### Build 50 interruptions and replay

In the same guest after the first 20 opens and five-minute idle, used the original local media files, synthetic faults and window-only timing procedure. The 36 five-second readings had main PSS median / P95 / high of 210.4 / 257.6 / 260.6 MiB and USS of 184.5 / 231.6 / 234.6 MiB. The same process remained in the foreground. The intensive capture workload ended with 1,372.9 MiB of guest shared memory. Use the low-frequency comparison to judge playback memory.

- The 1080p60 MP4 paused at 33 s, resumed and sought to 38 s, then advanced to 53 s. The 4K clock went from 5 s to 47 s with 19 audible markers. Switched to 720p and stopped. HLS reached 56 s and released playback on natural completion. The numbered frame method measured median apparent audio lag of 336 ms over 12 markers, 319 ms over seven after seeking, and 366 ms over 14 on HLS. The measurements include the emulator and host capture path.
- Re-sent the same URI and Play immediately after Stop for both 720p and 1080p60. The new build reached 2 s on all four starts. Each Stop cleared the times, flags and transport. Both second starts had failed on build 9. The guest lifecycle and SDK incident checks had no matching incident.
- A private diagnostic build ran on the host during part of the fault tests after the timed memory run. All waits below are source-side delays. Position is in seconds at the last wall-clock sample.

| Fault | Wall time | Build 9 A / B | Build 50 A | Observation on 50 |
| --- | ---: | ---: | ---: | --- |
| One 503 | 19 | 18 / 18 | 18 | All 19 checks had three flags |
| One outage of 16 s | 36 | 29 / 29 | 28 | First sample above 9 s at 17 s |
| Each request delayed by 16 s | 38 | 9 / 9 | 30 | First sample above 9 s at 18 s |
| Stop at 13 s during a 24 s delay | 32 | 9 / 9 | 0 | The final 20 checks were empty with zero times and flags |

### Simulator setup and focus

- With a separate profile active, `vega virtual-device status` returned `running=false` while `vega device is-connected -d Simulator` succeeded. The smoke script listed all devices, omitted the package digest and could issue a start command in this state. Two new offline tests failed before the change. `2273cac` checks both signals, validates the file and limits all queries to the Simulator target. Synthetic cases cover a connected guest, startup in progress, unavailable status, wrong architecture, changed package, installed and absent packages, unknown installation state and install failure. `sh -n tools/simulator.sh` and `npm run test:soak` passed, 19 cases without skips.
- Run 50 B opened the 5:05 public episode before timing. The setup check 0.6 s after Back did not observe a card at least 400 px wide. The next independent check showed the expected first Popular card, zero playback flags and the same foreground process. Continued to the correct Continue Watching card and only then started the timed run. Kept the setup miss separate from the 20 timed exits.
- A React Profiler test reproduced an initial commit with a header and zero cards even when the matching page was already in memory. `3f4c57e` initializes the grid from the matching account and page on its first render. A different scope still gets no cached cards. Strict host checks and 13 + 68 + 19 tests passed. This identifies a window without a target. Check real rapid direction presses before attributing older missed observations to this window.

### Build 50 paired playback

Followed the [paired guest procedure](#paired-guest-procedure) on the same public 852 × 480 episode, starting from the first Continue Watching card. Initial opening checks took 3,166 and 2,891 ms. Both guests completed 20 timed opens with motion, correct focus and the same foreground process. Both the 1.2 and 4 s exit checks showed zero playback flags on all 40 exits. No gaps across the 240 five-second samples. Reported Swap PSS and DRM were zero.

| Phase | N per build | PSS 9 median / P95 / high, MiB | PSS 50 median / P95 / high, MiB | USS median 9 → 50, MiB |
| --- | ---: | ---: | ---: | ---: |
| Warm | 24 | 150.72 / 151.01 / 151.01 | 150.22 / 151.35 / 151.35 | 124.84 → 124.67 |
| Open and exit | 96 | 181.22 / 191.16 / 191.66 | 182.33 / 194.05 / 194.98 | 155.30 → 156.40 |
| Idle | 120 | 191.20 / 191.64 / 191.66 | 189.03 / 189.03 / 189.05 | 165.29 → 163.12 |
| Last minute | 24 | 191.20 / 191.64 / 191.64 | 189.03 / 189.03 / 189.03 | 165.28 → 163.11 |

The two runs on 50 retained an extra 39.30 and 37.68 MiB over their warm minute. The original runs retained 39.75 and 41.20 MiB. Pooled cycle PSS rose by 1.11 MiB at the median and 3.32 MiB at the high. Idle median fell by 2.17 MiB. All three builds 9, 35 and 50 show a large initial rise followed by flat idle readings. There is no general saving across the workload.

The two medians from OK to picture on 50 were 2,336.5 and 2,704.5 ms. Across 40 opens per build, median / P95 / maximum went from 2,669 / 2,969 / 3,265 ms on 9 to 2,517 / 2,953 / 3,046 ms on 50. The between-run spread exceeds the pooled median change. Keep these times separate from native decode latency.

After 50 B, canceling a preview preserved normal progress from 50 to 53 s. Confirming the second seek reached 94 s. Reopening the same episode reached 99 s after picture confirmation. The two additional picture checks took 3,047 and 4,169 ms.

### Build 50 Home and live continuity

Used the second guest for Home during the episode, then Popular loading and live playback. The live series comprised six short returns, one long return and two sets of seven. Sampled from Home dispatch until the last read around 5.6 s or 58 s in the extended visit. A forced process termination followed the last background sample of one active VOD case and one active live case. Time to return measures from launch dispatch to the confirmation or to a full-screen player with three flags.

| Scenario | N | Return median / P95 / high in s | Flag clearance median / high in s | Pre-Home PSS median / P95 / high, MiB | Last background PSS median / P95 / high, MiB |
| --- | ---: | ---: | ---: | ---: | ---: |
| Episode including cold return | 8 | 0.185 / 0.69 / 0.69 | 1.87 / 1.89 | 182.3 / 184.9 / 184.9 | 177.15 / 179.7 / 179.7 |
| Active live, warm | 16 | 3.38 / 4.60 / 4.60 | 0.67 / 1.87 | 194.35 / 202.1 / 202.1 | 180.85 / 194.5 / 194.5 |
| Active live, cold | 1 | 3.82 / 3.82 / 3.82 | 1.86 / 1.86 | 182.3 / 182.3 / 182.3 | 177.4 / 177.4 / 177.4 |
| Paused live | 4 | 0.155 / 0.36 / 0.36 | 1.855 / 1.86 | 185.4 / 201.7 / 201.7 | 171.35 / 192.3 / 192.3 |

- All 29 last background readings were clear. All 27 non-terminated cases kept the process. Every episode return waited for confirmation. Six confirmations advanced the clocks on the correct episode. Five had motion above 0.7. The cold return pair measured 0.12 with a clock change from 141 to 144 s. Both cancellations left zero flags. Home 0.69, 1.17 and 1.61 s into three Popular video launches produced three more prompts and cancellations back to the original card. The spot checks still exceed the [published background budget](https://developer.amazon.com/docs/vega/2.0/faq). Test whether graphics cache release helps on a separate guest.
- All 17 active live returns reconnected automatically. The minute away ended with a 2.74 s reconnect. All four paused returns prompted. Three confirmations and one cancellation worked. One new recommended room during setup failed the 15 s picture check and later showed Retry near the shared timeout. Back returned to the same card. Another room gave a picture in 4.84 s. The previously slow reference room had gone offline. Both the first attempt and manual retry reported offline in under one second, with no flags left.
- The live return check alone overstated playback quality. Of 20 completed live returns with playback, 19 picture pairs exceeded 0.7 but nine end samples had just two flags. Continued observing that room. Only 116 of 300 quarter-second observations over 75 s had three flags. Two gaps without flags lasted about 15 and 17 s. The app showed a loading state. A further 128 s with the quality panel visible showed only original quality, two lines, repeated switches and a final Retry. Only 171 of 512 reads had three flags. After manual retry and a line switch, 86 of 300 did. A lower tier was unavailable in this room.
- The last follow-up lost a tree query at 75 s. The host window detector received sound and zero screen samples during both panel checks. Guest full pressure reached 7.25% over ten seconds with 6.21 s of cumulative pressure. Do not count this sequence as a sustained pass or assign all stalls to the source or the app. No matching incident, native background release warning or adapter timeout was found in the filtered observations. Use a fresh guest and fewer image requests for the longer run.

## Release regression · 1.0.1 build 53

Built the simulator package from `5e5f176d77e74c75d0ebe64509813f976cbdd0b2` with the AArch64 Compose command above, including `3f4c57e`. The strict project gate, 44 pinned dependency findings, native validation, VPT and 14-entry package check passed. Verified SHA-256 `2ac2b00ebd7eee94221de484863ba1325aa1af9b05db997d0a3d40541bc0ae4b` before installation. Separate SDK 2.0.15159 guests, Chinese interface and no hardware.

### Direction keys immediately after Back

Used the [six-round procedure](simulator.md#playback-checks) with a synthetic 720p cast. Numbers count correct final positions. No extra key should restore card one. Right should reach card two. All three runs cleared the media flags and sender ownership on each exit.

| Build | No input | 30 ms | 80 ms | 120 ms | 200 ms | 350 ms | First card with no input, median / high in ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 50 | 6/6 | 0/6 | 2/6 | 5/6 | 6/6 | 6/6 | 529.5 / 542 |
| 52, same navigation as 50 | 6/6 | 0/6 | 4/6 | 6/6 | 6/6 | 6/6 | 512 / 524 |
| 53 | 6/6 | 6/6 | 6/6 | 6/6 | 6/6 | 6/6 | 523.5 / 531 |

The interval columns start at command completion, typically about 290 ms after Back dispatch. The final column starts at dispatch and includes accessibility polling. Grid availability for the next key improved with the synchronous cache read. Time to the first focused card changed little. No buffered replay or forced focus movement was needed. An exploratory Right at 124 ms from dispatch on 50 overlapped Back and left the player open. Excluded that case and an initial check that sent Stop after the owner had already closed. These command timings do not measure a physical remote.

On build 53, repeated the return check with four real Popular videos in a square. Used Right, Down, Left and Up, each with 0, 30, 80 and 120 ms after Back command completion. All 16 videos showed changing frames. Median / high time to picture was 2,863.5 / 4,734 ms. All 16 returns moved exactly one card and had zero flags at two seconds. The app stayed in the foreground. The subsequent guest lifecycle and SDK export check found no matching incident.

### Background graphics cache experiment

Tested a private AArch64 build 52 from `94cfd07` with a C++ request to clear the UI memory cache on its run loop. VPT passed, SHA-256 `70acb7785d481cabc4e03ce828a7c0736e57fcde8ecd45804487e1ac47ae7003`. The native bridge accepted six requests. The filtered log did not confirm completion of the scheduled work. No change to process limits or system configuration.

After the respective 36 exits above, alternated three pairs of 4K30 MP4 and 1080p60 HLS casts per guest. At five seconds required three flags and playing state, then an advancing clock before Home at seven seconds. Relaunched after ten seconds and checked focus and empty transport. The last background sample was near 9.7 s. PSS and USS are for the main process, in MiB.

| Build | 4K background PSS median | HLS background PSS median | All background PSS median / high | Background USS median | Card after relaunch, median ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| 50 | 222.57 | 189.20 | 205.19 / 228.41 | 176.38 | 306.5 |
| 52 | 212.63 | 189.03 | 200.38 / 218.13 | 172.56 | 304 |
| 53 | 242.58 | 202.45 | 209.93 / 247.10 | 181.20 | 308.5 |

All 18 visits kept the process. The first observation with zero flags took at most 1.53 s. All returns had zero position and duration, no media and first-card focus. Median PSS on 52 was lower by 4.81 MiB than on 50. The 4K readings within 53 varied by 30.21 MiB. Every last background reading exceeded the published 150 MB budget. A single mixed session per build cannot establish a repeatable reduction. Excluded the graphics module and its generated files. Use clean guests and controlled playback order for the main comparison.

### Exit time on the JavaScript thread

Instrumented private AArch64 copies of build 53 with numeric event times. VPT, strict type checks with the pinned vendor findings and all 14 package entries passed. Tested the same 720p fixture and Back procedure for two rounds each. No diagnostic markers ship in the app.

| Pilot | Measurement | SHA-256 |
| --- | --- | --- |
| 54 | Layout, card and release timestamps | `b1a2439563913a346e7e8f241f02649dbecd57ca10eb04b4812ca98e9d7a6726` |
| 56 | Timing around pause, source reset and native completion | `119d326283a0ca0c101c9c81acad9f5acb51241c0ed63a74a8f55c08c98fb324` |
| 57 | Delegate final MP4 source release to asynchronous native shutdown | `0994e69adb4890940edd392d998465fadba07a417f2403e3252ece30ba9e14dc` |

On pilot 54, invoking the player release took 105–163 ms across twelve cast exits and less than one clock tick on four public VOD exits. All sixteen final positions were correct. Pilot 56 isolated the stall to the synchronous MP4 source reset. Pause took at most 1 ms.

| Median / high ms, 12 exits each | 56 | 57 |
| --- | ---: | ---: |
| JavaScript call to release | 134.5 / 205 | 1 / 5 |
| App Back handler to first animation callback after layout | 143.5 / 222 | 10.5 / 15 |
| App Back handler to end of native release | 145 / 225 | 144 / 205 |
| Host dispatch to first observed card in Appium | 529 / 571 | 528.5 / 546 |

The JS thread became available earlier while native release continued for about the same total time. The animation callback measures JS scheduling. Neither that callback nor the first readable tree measures pixels reaching the display. Both pilots passed all twelve focus checks with no playback flags at two seconds.

On 57, alternated 4K and 720p pairs. Sent Home immediately after the Back command or the sender Stop response. All eight visits kept the process and cleared all three flags. Every return showed the first card, empty transport, zero times and zero flags. Median launch to card was 311 ms. Maximum last background PSS was 252.70 MiB. The lifecycle history and SDK export had no matching incident.

Two regression tests failed before `409e16c`. The checked-in change distinguishes retiring a player from freeing its adapter for reuse. Both paths drain the two tracks, cancel pending work and revoke the URL. Direct Home still requests synchronous release. The ordinary fallback path still resets the media element. The next native player waits for asynchronous release on exit. The host strict gate and 13 + 70 + 19 tests passed with no skips. Repeat rapid Stop, Home, long casts and decoder renewal in the release.

### Returning free memory after Home

Instrumented private AArch64 builds from `5e5f176` using the same extra native module for both arms. Recorded allocator totals and aggregate fields from the app's own memory mappings. No raw mappings, identifiers or content in the results. Some in-process timestamps were missing from the log around suspension. Use the external system observations below for matched comparisons. SDK 2.0.15159, strict project gate and 14-entry VPT checks passed for each.

| Pilot | Additional behavior | SHA-256 |
| --- | --- | --- |
| 55 | Observations only | `642c8b45bbb6177c5c2f17217d502faac461db01e4f4e3e6cf68bececbd4e01c` |
| 58 | Request `malloc_trim(0)` after native release on Home | `961a2fe73c92a7a47a3eacabc2f344f25ec0aa7fe70832e611793cb3fdf78e4f` |
| 59 | Alternate the request and a control in one process | `a921a6b800f18995ea4ff962774258fe213d301c786829761f4994f11f449218` |

With 55, five complete sets of in-app samples showed 77.56–164.60 MiB of free arena space immediately after the synchronous release. This includes blocks that have no resident pages or cannot be returned as whole pages. The earlier [pilot 18](#memory-reclamation-experiment) on short VOD visits had shown little benefit. Tested a higher rate workload from an empty guest before measuring short episodes again.

| Scenario, last background PSS median / high, MiB | 55 | 58 |
| --- | ---: | ---: |
| Three 4K30 MP4 and three 1080p60 HLS visits | 190.08 / 224.84 | 164.03 / 188.40 |
| Five subsequent episode visits | 180.9 / 185.1 | 184.9 / 187.7 |

For MP4 alone the median changed from 207.56 to 166.77 MiB. For HLS it changed from 183.77 to 161.29 MiB. All twelve casts advanced before Home and returned to a clean transport. All ten VOD visits prompted. Confirming eight times resumed on the correct episode with motion. Both cancellations worked. All 22 visits retained the process and cleared media flags. No matching SDK or guest lifecycle incident. The last background PSS for episodes increased by 4.0 MiB at the median. Keep these figures separate from the high bitrate casts.

In pilot 59, used the first and fourth pairs of Home visits as controls. The two middle pairs called the allocator after native release. Compared the sum of per-mapping PSS immediately before and after each call. The process was unchanged, and the same snapshot procedure ran for every control. Each number below is a decrease in MiB. These instantaneous in-process deltas have a different time reference from the last external reading.

| Scenario | With hint | Without hint | Time in call |
| --- | --- | --- | --- |
| 4K MP4 | 32.70, 29.89 | 0.00, 0.00 | 1 ms each |
| 1080p60 HLS | 13.34, 14.23 | 0.00, 0.00 | 1 ms each |
| Subsequent VOD | 2.60, 2.07 | 0.00, 0.00, 0.00 | 0–1 ms |

All eight cast and five VOD visits kept the process and cleared media flags. All four VOD confirmations showed motion. The last visit canceled to the previous card. The larger changes in the generated media cases support the hint for this workload. They do not establish compliance with the background budget.

On the same process, returned to the grid after two sets of four plays. Requested the hint 4.7 seconds after the library mounted. All eight external samples showed zero flags and the expected card after each exit. In-app PSS fell by 31.51 and 36.73 MiB for 4K, 31.98 and 31.35 for HLS, 11.49 and 8.69 for the public episode, and 9.78 and 6.32 for 720p. The call took 1–3 ms. External PSS near 4.7 and 5.7 s corroborated each change, with the later value unchanged near 8.5 s. The final part of the last pair overlapped the beginning of the ARMv7 Docker build. No matching lifecycle or SDK incident on this guest.

- `8570f46` adds a minimal allocator hint after background release and on memory warnings. The generated bindings come from the checked-in TypeScript contract. The package must register both TurboModules. An initial negative check against the real build 53 archive found an unrelated library without the module list. `46949a8` scopes the lookup to the application library. Repeating the check rejected that old archive with `Missing BiliMemory`.
- `7f7367e` schedules one hint after five seconds away from the player. The offline test verifies no call at initial launch, no call during rapid replay, one call after exit and cancellation on Home or unmount. All three Home and warning tests and the delayed exit test first failed on the earlier implementation. The host strict gate and 13 + 72 + 19 tests passed with zero skips. Next compare packaged and streamed copies of the same media, then test the release packages without instrumentation.

### Packaged media timing control

Private pilot 51 added a generated 1080p60 numbered MP4 to the build 50 archive and allowed the native player to open it directly. The AArch64 strict gate, ABI and 15-entry VPT check passed. SHA-256 `4c846769d45030e16ac4b9b2f06340951b914e3adc7f85dfb09939605b2a1156`. No fixture or path switch in the distributed app. This follows the [Vega native player API](https://developer.amazon.com/docs/vega/2.0/media-player-hello-world).

The window capture provided audio and zero screen samples. Used [numbered frames](simulator.md#audio-timing-control) from the simulator screenshot endpoint, timed at request midpoints. In each 23 s capture the detector matched 20 numbered frames. All six playing cases showed motion, three media flags and an advancing clock. Initial captures overlapped a separate Docker build. The last asset and MP4 trials ran after the build.

| Same guest, in order | Tones | Apparent median audio lag in ms |
| --- | ---: | ---: |
| Packaged file URI | 11 | 357 |
| Native LAN HTTP URL | 0 | No picture or active flags by 16.54 s |
| Packaged absolute path | 11 | 348 |
| HTTP MP4 using the app's range reader | 10 | 344 |
| Local HLS through Shaka | 10 | 338 |
| Packaged file URI again | 11 | 358 |
| HTTP MP4 using the range reader again | 10 | 351 |

Stop cleared the sender and flags after every attempt. No matching incident. An offset of similar magnitude occurs with the native packaged file, without the HTTP reader, MP4Box, Shaka or a delivery network. This comparison cannot distinguish emulator output delay from host measurement effects or establish hardware sync. Avoid a hard-coded time correction. The native HTTP attempt remained in transition, so keep range playback for these casts.

## Release regression · 1.0.1 build 60

Used a fresh Git archive of `325c65e6b1003e65b289324529e24824eeface86`. On the same Apple Silicon host ran `docker compose run --build --rm -T build sh docker/build.sh` and `docker compose run --build --rm -T -e VEGA_TARGET=aarch64 build sh docker/build.sh`. Both passed the strict application gate with the same 44 vendor findings, VPT, ABI, both TurboModule registrations and all 14 entries. Confirmed both SHA-256 files on the host. Only AArch64 ran on the simulator.

| Target | Package in dist | Bytes | SHA-256 |
| --- | --- | ---: | --- |
| ARMv7 | `bilibili-vega-1.0.1-60-armv7.vpkg` | 1,995,656 | `6d204e8720b40dd9e63400d5d4315422e9292c20844ce1c3f71fc9750fae064b` |
| AArch64 | `bilibili-vega-1.0.1-60-aarch64.vpkg` | 2,034,918 | `5610daa5ec2c9b5ae7e7f35e7ab81b4e3bf6075c5d827f3104e65e5795998d64` |

### Recommendation changes, playback errors and an audio control

In separate clean guests, tapped six adjacent live recommendations under each package. The lists changed between launches, with no matched cards. Use these as descriptive results only. The five successful picture times in ms (median / nearest-rank P95 / maximum) were 2,982 / 4,116 / 4,116 on build 9 and 3,761 / 3,811 / 3,811 on build 60. One entry per list did not start by 39.8 s. Build 9 still showed loading. Build 60 showed Retry. A separate trace of the failing card saw three timeouts across lines 1, 2 and 1, no advancing clock and Retry at 35.33 s. Back returned to the same card. Focus identity matched even where a strict bounds comparison initially failed on layout rounding.

- Build 9, preferred 10000 and offered 250. In 168 s the clock reset three times. All three VLCM media flags were absent for runs of 1.75, 1.25 and 1.25 s. PSS over 672 samples was 197.5 / 204.5 / 205.5 MiB. Six short system audio probes contained signal.
- Build 60, available 10000. The clock advanced from 14 to 142 s over 128 s. All 512 samples had at least one flag, all four audio windows contained signal and five picture pairs changed. PSS was 199.4 / 201.4 / 201.6 MiB.
- Build 60, preferred 10000 and offered 250. The line changed after an initial 1.75 s zero-flag gap. Playback continued at 250 until about 151 s, then stopped. PSS over 672 samples was 218.0 / 234.5 / 235.5 MiB. Retry encountered native media error 3. The client incorrectly called this a timeout.
- In the same failing guest a 56 s local H.264 + AAC MP4 stopped at 8 s with seven audio sink error callbacks, one media error 3 and zero non-silent buffers out of 1,001. Removing AAC without changing the H.264 stream allowed the clip to reach 19 s by the 20 s observation. On a separate build 9 guest both controls reached 19 s with 80/970 and 0/965 non-silent buffers respectively. No matching crash, ANR, low-memory kill or media reclaim incident was found. This isolates a guest audio failure that can also affect local playback. It does not explain every live timeout or identify every error 3 as an audio fault.

### Recovery at the lowest live tier

Four new tests failed on build 60. In `0306f65`, keep the existing overall retry and startup limits. On native media error 3, lower the quality where possible or renew at the floor once, preserving failed line history there. A repeated error at that tier offers manual Retry and names the media error. Buffered progress for 30 seconds clears the transient failure history, so preferred quality can return after stability. Pause and repeated buffering do not replenish the budget. A terminal direct media error also uses the localized message. Host typecheck and `npm test`, `npm run test:client`, `npm run test:soak` passed 13 + 76 + 19 tests with no skips and 44 known vendor diagnostics.

## Release regression · 1.0.1 build 61

Built a clean archive of `8eacfb05657010180d022a13cf779b96d36bddf1` on the same Apple Silicon host with SDK 2.0.15159. Both `docker compose run --build --rm -T build sh docker/build.sh` and `docker compose run --build --rm -T -e VEGA_TARGET=aarch64 build sh docker/build.sh` passed strict app type checking, VPT, ABI validation, both native registrations and 14 package entries. Rechecked both SHA-256 files on the host. All simulator runs below use the AArch64 release unless explicitly marked as controls. No physical device, replacement installation, real account or social write.

| Target | Package in dist | Bytes | SHA-256 |
| --- | --- | ---: | --- |
| ARMv7 | `bilibili-vega-1.0.1-61-armv7.vpkg` | 1,995,577 | `137f6e2076fb13b8f8be54e7ae010d2daffa8f3e37cc9e780c257b6f043ef475` |
| AArch64 | `bilibili-vega-1.0.1-61-aarch64.vpkg` | 2,034,810 | `bb4a1374e797031290e00e5a62805a768c700565017771ae840cea3d32387645` |

### Isolated native playback and synthetic failures

A local AArch64 control from the build 61 commit used a loopback HLS fixture with a numbered picture and AAC, synthetic tier metadata and a call to the recovery callback after four seconds on each of the first three decoders. Build 62 was confined to the test directory, SHA-256 `c49d505bb254330c0b975496a581b030c5d00780bcd3ee22926cf3eb7078e6ae`. The release contains no injection.

The first 250 failure reconnected at 4.86 s. The second left zero media flags and focused Retry at 10.75 s with the localized media error 3. The prompt persisted until confirmation. A manual retry started at 10000. The third failure at 4.37 s brought back 250 by 5.40 s. The panel showed 10000 again at 51.60 s and the renewed clock reached 13 s by the end. No matching system incident. This checks recovery timing, controls and real decoder replacement. The two tier labels shared one test video, so a bitrate change or repair of a broken simulator sound output is outside this control. Next repeat the room, lifecycle, remote and cast workloads on the unchanged release.

### Public live playback

Used the [live quality procedure](simulator.md#live-quality-and-media-errors). Summaries below use median / nearest-rank P95 / maximum. Picture means the first sampled video image, including input and capture latency. All counts refer to one guest per release. Public recommendations changed, so the following is a check of availability and cleanup across different sources.

| Version and entry | Pictures | Picture ms | Main PSS at successful opens, MiB | Back to first zero flags, s | Correct card after Back |
| --- | ---: | ---: | ---: | ---: | ---: |
| 9 recommendations | 5/6 | 2982 / 4116 / 4116 | 181.4 / 192.9 / 192.9 | 0.94 / 1.26 / 1.26 | 6/6 |
| 61 recommendations | 6/6 | 3184 / 3621 / 3621 | 180.9 / 194.1 / 194.1 | 0.94 / 1.25 / 1.25 | 6/6 |
| 61 CS2 search | 6/6 | 3499.5 / 4665 / 4665 | 213.0 / 217.2 / 217.2 | 1.25 / 1.26 / 1.26 | 6/6 |

The area directory showed six groups, six subcategories and six rooms on their respective first pages. A room reached moving HLS at 250 in 3,811 ms. Back returned to the original result, category, group and recommendation page. One CS2 quality panel sample was unavailable. No matching incident in SDK history or exported reports.

- An actual room closed while running at 250 with 10000 selected. The clock reached 59 s. Offline and Retry appeared at the 44 s observation. After 175 polls with all flags present, 497 consecutive 250 ms polls had zero flags. Manual Retry confirmed offline.
- The next room retained 10000 and delivered 250 on the first line. The clock advanced from 12 to 179 over 168 s with no reset. All 43 menu samples agreed. All 672 flag samples had three flags, all seven picture pairs changed and all six audio probes had signal. PSS 196.6 / 199.7 / 199.8 MiB. Compare the three resets on build 9 above, with different content. Returning to Auto and switching to line 2 gave 128/128 full flags, a clock from 16 to 47 in 32 s, two moving pairs and a non-silent probe.
- Ten live control loops had Up at 117.5 / 168 / 168 ms and Back at 329 / 521 / 521 ms. These measure host dispatch to the observed focus change. They include automation cost.
- `node --require ./tools/register.cjs --test tools/mp4-seeks.test.cjs` passed all three FFmpeg and MP4Box integration checks. Across 720p30, 1080p60 and 4K30, the tests checked 130,544, 173,780 and 102,233 samples respectively. The media source buffers in this offline test are substitutes.

### Vertical focus delay on the live page

Build 61 took a median 267 and 262 ms for vertical moves in successive 36-key loops after playback. The same process took 48.5 ms on the CS2 results page. Individual accessibility tree reads while waiting for focus had a 4.45 ms median on Live. A run on a new guest before playing any video reproduced 267.5 ms on Live. The bottom card extended to y=1072 on the 1080p guest, compared with y=1010 on the search page.

A private AArch64 control from build 61 reduced the available cover height to 312 px on Live and kept the bottom edge at y=1028. Build 63 passed the package gate and VPT, SHA-256 `741f603d72789241d0ff99aea7ad0a5385e9c2b763b8ada80766cbc196d89de8`. The two 36-key loops then took 54.5 and 55 ms for vertical moves, with maxima of 66 and 59 ms. Both 14-key bursts ended on the expected card. An extra 200 ms transition is consistent with automatic scrolling near a viewport edge.

One new layout test failed before `32900f1`. Reserve space for controls, captions, text scaling and a bottom inset before sizing the two rows. Keep the original aspect cap for smaller covers. The strict application check and all 13 + 77 + 19 offline tests passed. Next repeat these checks on release packages in all three column modes, including larger type, then repeat playback and memory workloads.

## Release regression · 1.0.1 build 64

Package source `b8da749551d8536be81f5741111b3cbd2c77856b`. On the Apple Silicon host, used a clean Git archive with the same pinned SDK, React Native and Shaka versions. Ran `docker compose run --build --rm -T build sh docker/build.sh` then `docker compose run --build --rm -T -e VEGA_TARGET=aarch64 build sh docker/build.sh`. Both assemblies passed the strict application type gate with 44 pinned dependency findings, ABI and VPT checks, native module registration and all 14 package entries. Host `shasum -a 256 -c` passed for both outputs. Test guests used the following AArch64 digest. Hardware remains deferred.

| Target | Package in dist | Bytes | SHA-256 |
| --- | --- | ---: | --- |
| ARMv7 | `bilibili-vega-1.0.1-64-armv7.vpkg` | 1,995,478 | `996591a068a9de8f702c57df50462196bb91d4534210fe08d305aba68ac0d160` |
| AArch64 | `bilibili-vega-1.0.1-64-aarch64.vpkg` | 2,034,975 | `cabcd6f2967e5015cc8bc4d96e7875c7d6caecf7b17897999e85b4e311ed72eb` |

Unless otherwise stated, timing and memory triplets in this section are median / nearest-rank P95 / sampled maximum. Timings include the host and automation. PSS is main process proportional set size in MiB, with 1 MiB = 1,024 KiB. The three sampled VLCM flags describe the audio, video and media sessions. A flag does not establish an advancing clock, motion, audible sound or a frame rate. A zero count is a release check. Aggregate memory pressure and incident records are separate checks.

### Remote grid comparison

Cold-started each package on a new guest. Opened Live from Popular before starting any video. For three columns the path was Right, Right, Down, Left, Left, Up repeated six times. Repeated the first 14 keys as a burst. For two and four columns used the corresponding perimeter loops and eight-key bursts. Each single step had to reach the intended bounds and retain focus after the key command returned. Burst checks used the final card. Both guests used the public recommendation page, so the cover images could differ. The first four-column harness attempt on 9 measured the origin before the page settled. Right reached column two as the grid moved from y=190 to y=220. Repeated from the settled grid. One empty tree read after changing type on 64 was followed by confirmation of the selected 130% setting before measuring.

| Live layout | Keys per build | 9 dispatch to focus, ms | 64 dispatch to focus, ms | Vertical moves per build | 9 vertical, ms | 64 vertical, ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 3 columns | 36 | 163 / 271 / 272 | 57.5 / 76 / 205 | 12 | 265 / 272 / 272 | 55 / 76 / 76 |
| 3 columns, repeat | 36 | 172.5 / 269 / 272 | 55 / 86 / 177 | 12 | 265 / 272 / 272 | 57.5 / 86 / 86 |
| 2 columns | 16 | 229.5 / 270 / 270 | 58.5 / 87 / 87 | 8 | 263 / 270 / 270 | 64 / 87 / 87 |
| 4 columns | 24 | 50.5 / 63 / 160 | 59 / 74 / 75 | 6 | 48.5 / 56 / 56 | 58.5 / 73 / 73 |
| 3 columns, 130% text | 36 | 125.5 / 269 / 285 | 57 / 79 / 167 | 12 | 254.5 / 285 / 285 | 58.5 / 79 / 79 |

All 148 measured moves and five burst endpoints (58 keys) passed on each release. The four-column grid retained its dimensions and was slightly slower at the median on this pass. The other layouts avoided the repeatable long vertical transition. The 130% lower edge moved from y=1070 to y=1024. On the default three-column grid the two horizontal medians were 55 and 54 ms on 9, 58.5 and 55 ms on 64. The improvement is concentrated in the formerly slow transitions. These are virtual input measurements, without physical remote or panel latency. Next check real playback, including an extended CS2 room and memory after exit.

### Two half-hour CS2 sessions

Repeated the public live run in two different guests. Used 10000 (Original) and the first line in both measured intervals. The app reported no reliable frame rate or bitrate. Recorded 1,801 one-second flag samples and 361 five-second memory samples per run, with a maximum memory gap of 5.07 s. Each overlay phase has 120 scheduled samples. The last reading belongs to the whole session only. A moving picture here means a change above 0.03 in two cropped 80×48 luminance observations about 0.9 seconds apart. Audio checks count non-silent buffers in five-second output probes. Neither check establishes continuous playback between probes.

| Main PSS in MiB | Build 9, earlier room | 64, search after recovery | 64, category in a new guest |
| --- | ---: | ---: | ---: |
| Entire session | 229.3 / 239.6 / 248.1 | 257.9 / 271.2 / 274.6 | 208.1 / 211.0 / 213.5 |
| Overlays off | 222.5 / 225.9 / 227.3 | 226.8 / 239.3 / 242.1 | 207.1 / 207.5 / 210.9 |
| Danmaku | 229.3 / 234.7 / 238.0 | 260.7 / 267.7 / 268.9 | 208.1 / 208.1 / 208.6 |
| Chat | 235.2 / 242.1 / 248.1 | 268.2 / 272.5 / 274.6 | 210.2 / 211.3 / 213.5 |
| First and last minute medians | 215.4 → 235.6 | 232.7 → 271.8 | 204.2 → 211.3 |

- **Search and recovery.** An earlier room played through 550 consecutive full flag samples. One empty focus read stopped the first driver. The live clock had reached 588 s on recheck. The harness now retries an empty tree for up to 1.6 s. This room subsequently went offline with zero flags. A second CS2 result offered only Original. During initial playback, frequent gaps and automatic retries led to the timeout prompt. Manual Retry restored playback. In the following 168-second probe there were two zero-flag intervals of 4.75 and 13.5 s across line changes. The last line then continued advancing. This is a real start and recovery failure, excluded from the continuous interval and retained as a separate result.
- **Recovered interval.** Three flags in 1,783 of 1,801 samples, one or two in 18, never zero. The longest reduced run lasted two samples. The clock advanced from 175 s at the first statistics check to 1,965 s at the end. The observed drop count started and ended at 96. Picture changes in 27/30 pairs, non-silent output in 6/7 probes. Chat was connected for all ten checks with messages visible in six. Some intervals contained a static broadcaster image. PSS was higher than in the earlier build 9 run.
- **Fresh category interval.** Opened the live directory, online games, CS2 and an active match. An initial visit offered 250, then a different room delivered Original. The first measured picture there took 3,498 ms. Three flags in 1,801/1,801 samples. All 30 picture pairs changed. All seven audio windows contained signal. The clock advanced from 35 to 1,824 s between statistics checks. The observed drop count remained zero. The chat connection was visible in all ten checks. No message row was counted in this interval.
- Both half-hour intervals kept the same app process. Main USS was 232.2 / 245.5 / 248.9 and 180.1 / 183.0 / 185.5 MiB respectively. Swap PSS, ION and DRM were zero in these readings. Full guest pressure accumulated 0 µs. Guest-wide shared memory reached 1,254 and 871 MiB respectively. These figures overlap process memory. The different rooms, prior retries, sources and traffic preclude a controlled estimate of the cost of an overlay or a version-wide live memory saving.

### Home and exit after each live run

Sent Home after each half hour, stayed away 60 s and relaunched. Both processes survived. All three flags were already clear at 0.55 s and 0.49 s respectively, and stayed clear in all eleven background probes per visit. No matching app incident appeared in the two guest histories or SDK exports.

| Visit | PSS before Home, MiB | Background PSS, MiB | Return to three flags, s | First picture pair after return | Subsequent 96 s |
| --- | ---: | ---: | ---: | --- | --- |
| Search after recovery | 265.7 | 214.2 / 214.4 / 214.4 | 4.50 | Unchanged | One further clock reset before observation. Then 6 → 102 s at 10000, 380/384 full flags |
| Fresh category | 211.6 | 187.8 / 187.9 / 187.9 | 1.59 | Motion | 20 → 116 s at 250, 384/384 full flags |

The search room displayed a static broadcaster holding image during the return probe. Three audio windows contained signal but none of the four image pairs established moving gameplay. The category room showed motion in all four pairs and signal in all three windows. Both were set to Auto. The service returned a different tier on the second return.

Both Back actions restored the original card. All observations from two seconds onward had zero flags. Main PSS at about 4, 6 and 60 s after Back was 259.2, 216.2 and 216.2 MiB for the search result, and 209.0, 186.9 and 186.8 MiB for the category. The drop coincided with the deferred allocator request. After the minute, separately issued the SDK warning `vlcm trim-app --pid <guest-app-pid> --resource memory --level warn --action trim` only to the test app. PSS fell from 216.3 to 191.6 and from 187.0 to 168.6 MiB by 0.4 s and stayed there for 15 s. This measures a combined response to a system signal. It is outside ordinary app behavior. Both long-run background readings remain above the [published 150 MB budget](https://developer.amazon.com/docs/vega/2.0/faq). Next isolate the graphics cache contribution and compare rapid returns with the original release.

### Back immediately followed by a direction

Repeated the [Back test](#direction-keys-immediately-after-back) on the original build 9 and the release package from `b8da749`. Used separate virtual devices, one 720p MP4 over loopback and the same first Popular card. Sent Back after three seconds of playback. Each of six rounds had one plain Back and five with Right at 30, 80, 120, 200 and 350 ms **after the Back command returned**. Timings from dispatch include input transport and tree sampling. Tuples are median / nearest-rank P95 / maximum.

| 36 exits per build | 9 | 64 |
| --- | ---: | ---: |
| Expected card at two seconds | 36/36 | 36/36 |
| Back command duration, ms | 298 / 315 / 318 | 297.5 / 320 / 347 |
| First observed focus on either card, ms | 523 / 559 / 563 | 531.5 / 564 / 567 |
| Main PSS at two seconds, MiB | 179.7 / 186.3 / 189.2 | 181.45 / 189.4 / 192.2 |
| Empty transport with zero position and duration | 0/36 | 36/36 |

All exits cleared the three media flags. The first driver stopped at the old transport assertion on build 9. Repeated with observation enabled on both. Every build 9 exit still reported STOPPED at 3 of 56 seconds. The intermediate build 50 lost eleven Right commands. Build 64 preserves the original accuracy and clears stale media. The short-window memory figures precede the delayed allocator hint.

On 64 also played 16 real Popular videos, walking a rectangle with Right, Down, Left and Up. Rotated the delay from the Back command's return through 0, 30, 80 and 120 ms for each direction. All 16 showed motion, moved exactly one card and cleared the flags. First observed picture took 2,876.5 / 3,922 / 3,922 ms. Target focus from Back dispatch took 550 / 600 / 600 ms. Main PSS at two seconds was 234.65 / 239.5 / 239.5 MiB. These results do not measure the physical remote.

### Home during and immediately after casting

After the 36 exits on each guest, alternated three pairs of 4K30 MP4 and 1080p60 HLS. Required playback with three flags at five seconds and clock progress by seven seconds. Pressed Home, took eight scheduled readings through 9.7 s and relaunched at ten seconds. Counted a missing app as an interrupted visit. Never use its missing reading as zero PSS. A launch identifier alone can survive app loss. The new driver also checks process identity across the visit.

| Six Home visits | 9 | 64 |
| --- | ---: | ---: |
| Present throughout background polls | 4/6 | 6/6 |
| Last background PSS, survivors only, MiB | 209.14 / 217.16 / 217.16 | 202.12 / 209.46 / 209.46 |
| MP4 median at last poll, MiB | 210.36 (3) | 206.66 (3) |
| HLS median at last poll, MiB | 193.58 (1) | 201.82 (3) |
| First observed zero flags among survivors, s | 0.54 / 1.026 / 1.026 | 0.56 / 1.526 / 1.526 |
| First card on relaunch, all visits, ms | 217 / 1,691 / 1,691 | 332.5 / 366 / 366 |

Two HLS visits on 9 lost the process near one second. Found two matching `ReclaimMediaResource` reports. On 64 all six visits kept the process, emptied transport and returned to the expected card. No matching incident. Median return was slower and the two long cold returns disappeared. The unequal surviving populations preclude a paired memory claim. All last background PSS readings still exceeded 150 MB.

On 64 followed four local Back and four controller Stop commands immediately with Home. Used 720p and 4K MP4, two of each for each command. All eight returned to the card with zero media flags, position and duration and no active transport. Last background PSS near 6.1 s was 222.42 / 236.71 / 236.71 MiB. Return to focus took 330 / 349 / 349 ms. No matching incident in the guest history or SDK export. Next repeat the UI cache experiment alongside the allocator hint.

### UI cache control with the allocator hint

A private AArch64 pilot 65 from `b8da749` called [IMemoryCacheManager](https://developer.amazon.com/docs/vega-native-api/2.0/interfaces.IMemoryCacheManager.com_amazon_kepler_uitoolkit_graphics) on the UI thread after the normal Home cleanup. Built with the same Docker target in an isolated copy. SHA-256 `03c4d53bbabbfadc8cde8798fa45cbd68d0827632a1b38b4cdd9ef410067675c`. The initial link lacked the graphics IDL dependency. The instrumented package passed after linking it. The first observation showed a two-column grid with focus on the second card. Restored three columns in Settings and checked the first card before warming up. All 36 quick exits selected the expected card and cleared transport.

Repeated the cast interruption procedure for eight MP4/HLS pairs in the same process. Scheduled a UI task on every Home. Within each block of four pairs the first and last were controls and the two middle pairs called `clearCache()`. Recorded task results when returning to the foreground. All 16 tasks ran, all eight calls returned, all 16 process checks matched and all final media flags were zero. No matching incident in the guest history. The SDK export was empty.

| Eight visits per arm | Control | Additional graphics clear |
| --- | ---: | ---: |
| Last background PSS for 4K, MiB (4) | 185.59 / 198.53 / 198.53 | 196.29 / 207.74 / 207.74 |
| Last background PSS for HLS, MiB (4) | 178.49 / 181.37 / 181.37 | 177.49 / 183.67 / 183.67 |
| Combined PSS, MiB | 179.95 / 198.53 / 198.53 | 180.91 / 207.74 / 207.74 |
| Return to the first card, ms | 95 / 318 / 318 | 315 / 330 / 330 |

The clear took 14.04 / 23.02 / 23.02 ms. Adjacent differences in 4K PSS ranged from −8.17 to +21.07 MiB. HLS ranged from −1.42 to +2.30 MiB. Excluded the change because the memory benefit did not repeat and median return took longer. Next check whether a different cache holding catalog images matters after paging.

`0002b1b` corrected both installation guides, which still named build 35. A new test first failed on those names and passed against 64. `npm run test:soak` passed 20/20 including that check. `c99165b` carries forward the removal of the superseded model assignment. Neither change alters an installed package.

### Catalog image cache

A second private AArch64 pilot, 66 from `b8da749`, called [IImageCacheManager.clear](https://developer.amazon.com/docs/vega-native-api/2.0/interfaces.IImageCacheManager.com_amazon_kepler_uitoolkit_view) with the memory option only. Disk cache and expiration settings were untouched. Release flags, strict application checks and the 14-entry AArch64 check passed. SHA-256 `1425da035e78f36d8e49ed9f12354f7b7a28683c36ee92c1b751c6f2d55c7cc6`. Both arms also requested the same second allocator trim in the UI task. Recorded the difference in allocator bytes in use immediately around the clear, before this second trim.

From Popular in a fresh guest, moved to page 6 and back to page 1 four times. Waited 3.25 s after each page transition. At both ends of each circuit pressed Home, sampled for 7.7 seconds and checked the restored page and card. The first and fourth circuits were controls. Then alternated four MP4/HLS pairs in the same process, keeping that assignment. The same process answered all 16 visits. There were no active flags at the last reading or after return. No matching incident in the guest history. The SDK export was empty.

| Workload | Last background PSS, control (4), MiB | With clear (4), MiB | Return to focus, control / clear medians, ms |
| --- | ---: | ---: | ---: |
| Catalog | 146.11 / 152.83 / 152.83 | 146.45 / 149.27 / 149.27 | 296.5 / 291 |
| Cast | 199.75 / 220.25 / 220.25 | 201.44 / 206.64 / 206.64 | 311.5 / 337 |

All eight clear calls completed. The median observed change in allocator bytes in use was zero in both workloads. The largest drop was 12 KiB in the catalog and 1 KiB during casting. All 40 page moves succeeded, taking 667.5 / 808 / 822 ms to observe the first card. PSS after the waits was 146.02 / 152.66 / 153.15 MiB. The eight last catalog background readings rose from 136.78 to 152.83 MiB. The experiment does not isolate retained images from other work. Kept the release free of both private cache integrations. Next repeat the paired VOD procedure and check a longer paging sequence on the release.

### Cast controls, delayed segments and audio on build 64

After the first paired VOD run, repeated the [cast procedure](simulator.md#reproduce-the-cast-checks) using local ranges and 56-second H.264/AAC sources. On build 64 the 1080p60 clock held at 31 s while paused, advanced from 38 to 53 s after seeking and had visible movement. The 4K30 clock advanced from 5 to 46 s. The 720p clip started, and 1080p60 HLS advanced from 3 to 37 s before ending. Direct Stop cleared all flags and transport. Re-sending each MP4 immediately after Stop started playback on both 720p and 1080p60. Both repeats on each of the two original guests had failed to start. The separate 60-switch test uses a longer sequence.

| HLS test | Two build 9 controls | Build 64 |
| --- | --- | --- |
| One HTTP 503 | At 18 s on both last polls | Retried at 0.59 s. Three flags in 19/19 samples. Clock reached 19 s |
| One 16 s outage | Reached 29 s after 36 s in both | Reached 29 s. Seven of 36 polls below three flags |
| 16 s delay on every attempt for one segment | Both stopped at 9 s with two flags by 38 s | Playing at 30 s after 38 s. Eight of 38 polls below three flags |
| Stop at 13 s with a 24 s reply pending | Both released but retained 9/56 s | No media and 0/0 s with zero flags for the remaining 20/20 polls |

The first 36 five-second PSS samples across the mixed clip sequence were 217.7 / 263.1 / 263.2 MiB. USS was 191.7 / 237.2 / 237.3 MiB. Maximum gap 5.07 s. The host could not uniquely identify the simulator window during that run. No audio data credited. Repeated the timing sequence after filtering by the visible simulator executable and geometry. Retried the pause/seek part separately because its window was unavailable on the second pass too.

| Apparent audio lag, ms | 9, median and markers | 64, median / P95 / high and markers |
| --- | ---: | ---: |
| 1080p60 MP4 | 347 (12) | 334 / 334 / 334 (12) |
| After pause, resume and seek to 38 s | 331.5 (4) | 334 / 335 / 335 (7) |
| 1080p60 HLS | 351 (14) | 351 / 351 / 351 (14) |

The repeated 4K measurement detected 19 tones. There was no validated frame matcher at that resolution. The second pass missed a screenshot and had a 9.06 s memory gap. The guest's cumulative full memory pressure counter reached 2.91 s by the end of the repeat. Exclude its memory readings from the version comparison. The app stayed present with no matching incident in guest history. The SDK export was empty. The [native control](#packaged-media-timing-control) showed a comparable offset. Kept device timing unchanged. Next combine both paired episode runs and verify warm and cold interruptions.

### Same episode on builds 9 and 64

Followed the [paired guest procedure](#paired-guest-procedure) twice on each build, including the same 5:05 public episode, 852×480 guest DASH and a twelve-second cycle. Ran the production `compare` from `tools/compare-memory.cjs` on the four runs. Each comparison window contained 120 readings at five-second intervals with no gaps. Combined the two runs per build below. A first picture needs three playback flags and a visible change from the grid. A second image confirms motion. Timings include the automation and public network.

| Measurement | Samples per build | Build 9 | Build 64 |
| --- | ---: | ---: | ---: |
| First observed picture, ms | 40 | 2,669 / 2,969 / 3,265 | 2,358 / 2,982 / 3,392 |
| Warm grid PSS, MiB | 24 | 150.72 / 151.01 / 151.01 | 144.58 / 144.73 / 144.73 |
| Opening and leaving PSS, MiB | 96 | 181.22 / 191.16 / 191.66 | 180.09 / 194.05 / 196.73 |
| Opening and leaving USS, MiB | 96 | 155.30 / 165.18 / 165.69 | 154.17 / 168.17 / 170.83 |
| Five-minute idle PSS on Continue Watching, MiB | 120 | 191.20 / 191.64 / 191.66 | 183.06 / 183.25 / 183.27 |
| Last idle minute PSS, MiB | 24 | 191.20 / 191.64 / 191.64 | 183.05 / 183.25 / 183.25 |
| Last idle minute USS, MiB | 24 | 165.28 / 165.67 / 165.67 | 157.14 / 157.29 / 157.29 |
| Last idle minute minus warm grid, MiB | One median difference per run | +39.75, +41.20 | +38.66, +38.14 |

- Both builds had 40/40 motion checks and 40/40 correct focus returns. All observations at 1.2 and 4 s after Back had zero playback flags. No process change. Swap PSS and DRM stayed zero. The idle grid here is in the foreground.
- The median first picture was 311 ms earlier. P95 was 13 ms later and the slowest observation was 127 ms later. The starting PSS was already 6.14 MiB lower. The last-minute absolute difference of 8.15 MiB includes that head start. The sampled peak during the cycles increased by 5.07 MiB. Samples taken specifically after motion had medians of 181.8 and 186.2 MiB. Do not infer a uniform memory reduction.
- Each minute's median during the opening and exit sequence on 64 was 161.12, 175.48, 188.90 and 186.74 MiB on one guest, and 160.72, 177.79, 188.72 and 186.66 on the other. The last minute declined in both. The final idle minute reached 183.25 and 182.86 MiB respectively. Check longer reuse in one process separately.
- Outside the timing window, canceled a seek preview on the second guest and confirmed a second seek from around 51 to 91 s. Reopening the same episode showed 99 s at the next visible clock reading. Those two additional picture checks took 4,493 and 6,787 ms. Keep them separate from the fixed 40 trials. Next verify Home during load, active and paused playback and intentional process loss.

### Build 64 suspension, cold starts and longer live returns

Used the second guest after the episode runs. Home visits lasted six seconds unless indicated. On four visits intentionally ended only this guest app after its background readings, then launched a new process. Return time ends at a focused confirmation for episodes and paused live, or at three flags and player focus for active live. Last background readings precede any intentional termination.

| Scenario | Visits | Return, s | First zero flags, s | Before Home PSS, MiB | Last background PSS, MiB |
| --- | ---: | ---: | ---: | ---: | ---: |
| Episode, including three cold returns | 10 | 0.15 / 1.50 / 1.50 | 1.85 / 1.88 / 1.88 | 182.1 / 186.2 / 186.2 | 173.75 / 179.8 / 179.8 |
| Active live, warm | 16 | 2.235 / 3.06 / 3.06 | 0.67 / 1.88 / 1.88 | 183.15 / 193.6 / 193.6 | 168.2 / 180.4 / 180.4 |
| Active live, cold | 1 | 3.26 | 1.85 | 191.0 | 178.8 |
| Paused live | 4 | 0.275 / 0.44 / 0.44 | 1.85 / 1.87 / 1.87 | 179.05 / 186.1 / 186.1 | 165.45 / 180.1 / 180.1 |

- Episode returns prompted ten times. Eight confirmations and two cancellations. The first cold return went from 139 s to 141 s. An empty Appium tree at the second check failed the driver. Manual inspection showed the same episode at 158 and 161 s with three flags. After allowing an empty tree up to 1.6 s to populate, two more cold returns went from 169 to 173 and 176 to 180 s. Six of the eight short image pairs exceeded the 0.7 motion threshold. All eight final checks had three flags.
- Also pressed Home 0.67, 1.15 and 1.61 s after opening a Popular card. Two visits started before media flags and one after. All three prompted, retained the process and returned to the original card on cancel, with zero last background flags and PSS of 133.0, 134.8 and 139.5 MiB.
- All 17 active live returns reconnected automatically. A 60 s absence ended in a 3.06 s return with a changed picture. All four paused returns prompted, including one cancellation. All 20 live checks after playback had three flags. Eighteen pairs exceeded the motion threshold. Keep low-change pairs inconclusive for motion even with three flags.
- All 34 visits had zero last background flags. All 30 visits without explicit termination retained the process. No matching incident in the guest history. The SDK export was empty. Private logs only support lower bounds on cleanup events. Background memory can still exceed the documented budget.

**Initial live failures.** The first recommended card stayed in loading past the driver's initial 15 s observation and ended at Retry. Retrying that card gave zero flags through another startup budget and the timeout prompt at 35.255 s. The filtered log contained generic adaptive failures without a specific reason. Moving one card right reached three flags in 2.35 s, with motion. After the deliberate cold return the new first slot reached three flags in 2.221 s. The recommendations can change. A separate guest listing request from the host received HTTP 412. It could not establish that the same room had recovered or explain the simulator's timeout.

After the last fourteen Home cycles, observed the live quality panel for 168 more seconds. The clock moved from 17 to 185 s, Auto at 10000 on line 1 of 2. All 672 quarter-second polls had three flags, with a maximum gap of 0.366 s. Seven of seven picture pairs changed and all six short output probes had non-silent buffers. PSS was 193.8 / 196.1 / 197.0 MiB. USS was 165.2 / 167.8 / 168.4 MiB over 43 readings. Back returned to the original card with zero flags. Next compare catalog navigation, remote controls and repeated browsing.

### Popular, playback controls and episode navigation

Used a fresh build 64 simulator guest. After the first card appeared, sampled the idle Popular grid for five minutes at five-second intervals. All 61 readings had zero media flags with the same process. Main PSS was 99.88 / 99.88 / 99.88 MiB and USS was 78.00 / 78.00 / 78.00 MiB. Last PSS was 0.42 MiB above the first. Three deliberate app cold launches on the same boot took 896, 1,668 and 1,692 ms to first observed card. PSS at that point was 88.9 / 89.0 / 89.0 MiB. The build 64 package is unchanged.

| Dispatch to observed focus | N | Median / P95 / high, ms |
| --- | ---: | ---: |
| Popular, three columns | 36 | 69 / 76 / 164 |
| Vertical subset | 12 | 69 / 74 / 74 |
| Up to the episode controls | 10 | 124 / 249 / 249 |
| Back from controls to full screen | 10 | 332 / 432 / 432 |
| Back from statistics to controls | 6 | 340.5 / 365 / 365 |
| Second Back to full screen | 6 | 342.5 / 531 / 531 |

All grid targets and the final position after a 14-key burst were correct. Pressing OK for 900, 1,400 or 2,100 ms first showed the focused Play action at 1.059, 1.466 and 2.263 s respectively. The simulator's long preset also finished on Play. None started playback. All four Back presses restored the first card.

- Advanced through Popular pages 1–6, played the lower middle card on page 6 and returned to its exact bounds, then returned to page 1 in five steps. First picture took 3,190 ms with a second changed image. Across the 14 readings including that playback, PSS was 120.68 / 175.45 / 175.45 MiB and USS was 98.99 / 148.67 / 148.67 MiB. The last reading was 74.21 MiB above the first. This includes first playback. Isolate page-only activity in a longer comparison.
- At 1.5× and 1× the clock advanced 15 and 10 s over separate 10.02 s windows. A five-second OK hold advanced 12 s in a 7.33 s observation around the hold, followed by 6 s in 5.87 s after release. Pause held at 73 s across 3.25 s and continued to 76 s. Confirmed 640×360 after choosing 360P, then 852×480 after Auto. The 95 kbps audio track was checked and a three-second output probe contained signal in 160/160 buffers. Selected AAC, opened the episode list and switched from episode 1 (305 s) to episode 2 (306 s).

### Audio failure after switching episodes

On the initial visit to episode 2, the clock hesitated at 8 s, then reached 15 s. Two short output probes returned zero non-silent buffers out of 158 and 266. A filtered guest observer recorded audio output errors and media error 3. After the compatibility fallback the app reported 360P. A second media error ended at the localized Retry prompt with zero flags. The desktop was locked when checked. This temporal association does not establish a cause.

Tested only synthetic media on that same boot. A local 1080p60 H.264 + AAC MP4 stopped at 8 s before the 16 s observation. A copy without the audio track played to 26 s, with moving images in three samples and the expected two flags. The video packet SHA-256 was `8e062262afb8dfc2871e20f64d93c61b41b205c88b4c7950c9c5d5fbbfd53bf9` for both using the [packet check](simulator.md#live-quality-and-media-errors). Restarted only the app and the original MP4 again stopped at 8 s. Both failed MP4 trials added seven audio output error callbacks and one media error 3 each. Stop cleared transport every time. No matching process incident in guest history. The SDK export was empty.

- Cold-booted two isolated simulators with builds 9 and 64 respectively. The screen remained locked at the start and end of both tests. Both played the same AAC file from 2 to 25 s through all nine scheduled checks, with all three flags, motion in all three picture pairs and no sampled audio sink error. The original retained a stale 25/56 position on Stop. The new app cleared it. A shell GStreamer test of the output sinks also failed on a guest with working in-app playback, so it cannot classify this fault. A synthetic silent pipeline to a fake sink completed.
- Repeated the public episode sequence on that new build 64 guest. An empty tree interrupted the first Auto control assertion. Rechecked the visible 852×480 and allowed a short retry on missing observations. Confirmed 360P, Auto, 95 kbps, AAC and episode 2 with motion at each check. The clock advanced from 7 to 117 s on episode 2. All 109 observations had three flags and the same process. Four of six additional image pairs exceeded 0.7. No recorded media error 3 or audio output callback. These observations establish clock and picture recovery on a new boot. They cannot guarantee audible output, physical-device sync or prevention of a future simulator audio failure.
- Next use controlled HLS paths to investigate unavailable primary lines, then compare the long paging and playback windows. Retain TypeScript and C++ pending physical measurements.

### Two-origin startup controls · 2026-12-30

Used three isolated AArch64 packages from the [two-origin procedure](simulator.md#two-live-origins), based on `b8da749` with two local HLS routes. SDK 2.0.15159, same Apple Silicon host, app strict checks and 14-entry package verification passed on each. Only these private copies changed the room list, offline response and playback API fixture. No synthetic path in the release. No sign-in or device.

| Diagnostic | Change from the control | AArch64 SHA-256 |
| --- | --- | --- |
| 67 | Current player | `ed8a1a6a9d83f8d937ba4589711abcff51607574838cf460902fb68e119021f5` |
| 68 | One initial playlist attempt when another valid origin was available | `773adf3488d452260e59d0c2a6cc362c62829c8e087f9abefa1b08d2cf5da5c9` |
| 69 | Shorten the second connection window only after an initial playlist timeout with an unused origin | `8b3e5aeadfd57e6ffdb12872eec47b01ea0607b72276b19b8e84e46f9c3d1bf3` |

Added `node tools/simulator-media.cjs --rooms` for replay after the initial private server trials. The fixture test first failed on the missing plan. `npm run test:soak` passed 21/21 on the host after adding it. On the running host fixture, a fresh `once` gave 503 then 200 on line 1, 200 on line 2 and a 64-byte 206 segment range on the lower tier. The synthetic picture has a frame counter. The timings below include the second consecutive positive flag poll. They cannot be directly compared with single screenshot times on the public service.

The first control visit intended to test cancellation accidentally waited for another terminal timeout. Recorded it separately at 35.14 s. The corrected control sent Back at 2.18 s, restored the original card and had no playback after the delayed response. One adapter cleanup timeout was counted in the control process. Its exact phase was lost from the rolling event sample. No matching guest incident or exported report. The first half of the 68 run overlapped compilation of 69. Next compare repeated faults and attempt cancellation during individual requests.

### Live playlist retry tradeoff

`67b551f` adds the host fixture. In `8cee03b`, the selector notes whether another valid, distinct, untried host exists for the same codec. Only on timeout of the initial top-level playlist does the player cap the second connection at 1,500 ms. The current Shaka retry event supplies the failed URI and request type. The engine reads the same per-request retry parameters on its next attempt. Verified in the pinned Amazon sources and against the loopback timing. See the [Shaka network implementation](https://shaka-player-demo.appspot.com/docs/api/lib_net_networking_engine.js.html). No additional request is made to test a host. The player still asks for a fresh offer when changing lines.

| Fault | Control 67, s | Skip retry 68, s | Short retry 69, s |
| --- | ---: | ---: | ---: |
| Healthy, median of three | 1.14 | 1.14 | 0.90 |
| Two-second primary wait, two trials | 2.92, 2.91 | 4.04, 3.17 | 2.89, 2.91 |
| Persistent primary 503, two trials | 2.64, 2.38 | 1.43, 1.42 | 2.96, 2.70 |
| Primary timeout, three trials | 10.30, 10.77, 10.53 | 5.78, 5.46, 5.45 | 7.71, 8.22, 7.82 |
| Both high-tier origins time out, three trials | 20.40, 20.66, 20.99 | 15.73, 15.34, 15.84 | 18.80, 18.62, 18.51 |
| Both high-tier origins return 503 | 4.68 | 4.19 | 4.66 |
| Primary segments delayed | 11.00 | 11.15 | 9.97 |
| One 503, backup delayed | 2.39 | 11.79 | 1.87 |
| One timeout, backup delayed | 5.97 | 15.56 | 5.93 |
| All delayed, time to Retry | 35.10 | 29.32 | 30.24 |
| All 503, time to Retry | 30.31 | 29.07 | 30.48 |

The last two rows measure a terminal prompt. On clearing the fault, all six manual retries played within 1.22 s. Every measured picture pair changed. For both one-off failures with a bad backup, 68 unnecessarily dropped from 10000 to 250. Both 67 and 69 recovered on the original line at 10000. Kept the short retry. Its connection window can still miss a slow second response. Single-line rooms, duplicate hosts, HTTP errors, segment retries and later refreshes keep their original behavior. The second trial of 69 overlapped the next build at its tail. The timeout and host tests first failed with the former strategy. Host strict check and 13 + 77 + 21 tests passed after the change.

Both Back commands during 69's delayed playlists returned to the right card with zero flags. The additional observer showed an adapter timeout in both cases, about four seconds after canceling. The old request still retried after Back. The load held Shaka's player lock while destruction was waiting to detach. Next measure how this affects immediate replay.

### Memory sampler timeline

The previous host CLI accepted only one phase per invocation. Three separate invocations reset the clock, so raw output needed manual alignment before calculating a residual. Added the [ordered phase option](simulator.md#read-only-sampling) and kept the single phase format. A new test first failed when loading the CLI. `node --test tools/memory.test.cjs` passed 7/7 after the change. A temporary synthetic observer checked the actual CLI on Node 24. The disabled run never called the observer. With the marker, samples at 0, 5,002 and 10,002 ms produced the expected synthetic 10,000 KiB residual, zero gaps and private file mode 0600. These are fixture values. Next use this option alongside the cast controls on the simulator.

### Canceling an adaptive startup

Repeated the [two-origin cancellation test](simulator.md#two-live-origins) on fresh AArch64 simulators. Used the SDK, strict gate, VPT and package checks above. The starting diagnostic 69 used the retry logic in `8cee03b`. The network-only pilot 70 had SHA-256 `2fea632171384b283e2b2ec837c1061d0c0b798a76192b52f99584ee6c12cbb7`. The combined pilot 71 had SHA-256 `0c3d1253177f6b06d1300b545e7e017b688215b4c1e9617f5a6edb398b9c4f05`. All kept the synthetic room responses in a private package.

- In 69 an additional early Back check read a transient player focus before the card was ready. Repeated after waiting explicitly for the card. The five playlist and five segment interruptions then returned to the correct room. Seven of ten healthy replays generated two requests for the initial segment. Two adapter timeouts occurred within the ten measured cases, plus one on the interrupted focus check.
- In 70, destroying the networking engine stopped duplicate reads. The foreground load remained blocked when its internal preload manager ignored the abort. Both earlier cancellations and all five timed playlist cancellations hit the four-second cleanup deadline. The first four replays took 4.28–4.53 s. The fifth still showed only one flag at 14 s. The server recorded a line change before a later successful picture. Back then cleared the player. Stopped this trial before the segment sequence. A concurrent compilation affected part of 69 and 70. Both guests had no matching app incident in SDK history or the export.
- In 71, the adapter waited for the player and network to finish independently. The pinned preload manager propagated canceled loads to an attached player while leaving independent preloads alone. The [build helper](../tools/vega-shaka.cjs) checks the source digest and marks the change in source and package notices. `c133653` contains both changes. Tests for abort, destruction after an abort error and the canceled load result failed before the corresponding fixes. `9c0d8a0` added a two-line sender test. Typecheck passed with 44 pinned vendor diagnostics. Host tests passed 13 + 79 + 24 with no skips.

| Same ten immediate replays | 69 | 71 first | 71 repeated in the same process |
| --- | ---: | ---: | ---: |
| Back to card in s, median / P95 / max | 0.55 / 0.62 / 0.62 | 0.56 / 0.61 / 0.61 | 0.55 / 0.59 / 0.59 |
| OK to three flags in s | 3.12 / 4.52 / 4.52 | 0.81 / 1.10 / 1.10 | 0.78 / 1.36 / 1.36 |
| PSS at 1.5 s after the final Back per play in MiB | 192.30 / 202.33 / 202.33 | 209.37 / 216.16 / 216.16 | 217.34 / 224.41 / 224.41 |
| Correct card, moving image and same process | 10/10 | 10/10 | 10/10 |
| More than one initial segment request on replay | 7 | 0 | 0 |

The 71 guest also passed both two-second cancellations with no second playlist request. All 20 replays had one playlist and one initial segment on the healthy path. No cleanup timeout through those checks. The delayed primary trials gave 7.95, 8.02 and 7.56 s to three flags. The two delayed high origins gave 17.84, 19.04 and 17.97 s. A transient 503 and a transient timeout with a bad secondary recovered on the first line at 10000 in 1.63 and 5.72 s. The two all-fault cases presented Retry at 29.82 and 29.77 s and recovered in 0.92 and 0.98 s after clearing the fault.

The faster runs create more sessions per minute and started the timed replay test with higher PSS. Repeat at fixed spacing with separate guest boots and five minutes after exit before assessing memory. Next verify the same paths with the unmodified receiver and an independent historical JavaScript/TypeScript control.

Replayed eleven starts in the same 71 guest using the checked-in `--rooms` server. All had moving pairs, the intended quality and line, original focus and zero flags on exit. Both transient failures with an unresponsive secondary stayed at 10000 on the primary. This was a functional check during compilation of the historical packages. Through the final replay there was no observed cleanup timeout, app incident in the guest history or matching exported report.

### Historical AArch64 migration controls

The original ARMv7 artifacts remain unchanged. For this additional simulator control, extracted A from `ec241338cea7441eb7ac1eb6930bc919086da0cd` and B from `5b2e05dbe7a3ed4abe340a9704a8013a6e52bbbc`. These are the first baseline and the completed strict migration. Both use the original package identity and the original player build. Do not install these over an existing app.

- In each private archive copied only `docker/build.sh`, `docker/verify.sh` and `docker/verify.py` from `0c2718a` to apply the same target and metadata checks. Changed the type check to `npm run typecheck --if-present` in both and added `npm test` and `npm run test:client` immediately after it. Application files, lockfiles, player preparation and Dockerfiles came from the respective snapshot. The lock hashes include the harness dependencies and differ from the untouched upstream hash in section A.
- Ran `docker compose -p bilivegaab run --build --rm -T -e VEGA_TARGET=aarch64 -e BUILD_NUMBER="$n" build sh docker/build.sh` with 5 and 6 respectively. Both passed 13 + 6 tests, ABI, VPT and 14-entry verification. No skipped tests. A had no typecheck command. B passed the strict application gate with the same 44 known third-party diagnostics.

| Version | Lockfile SHA-256 | Package bytes | AArch64 SHA-256 |
| --- | --- | ---: | --- |
| 0.8.7 A, 5 | `c445a939aae1583c52d00b9c3c8ad36cc740f54e4046e4cad67acf6e6263c9b2` | 1,964,142 | `d1faea23c2afd584fa879dbcdba639ff5c6cc21325c9d6960e76bc6dfbba5c0b` |
| 0.8.7 B, 6 | `8eccf19528a2ac34249feae894d30ace409a678fb63186bd0009117aa744ec58` | 1,971,884 | `c2917fc0b2cbd12de7a489ac11de4b5973c46f77aa5fc82f41713bdbc11890d9` |

Next run the same local clips through each original receiver on separate empty guests. Keep this comparison separate from the comparison of the independent releases.

### Fixed-interval cancellation comparison

Ran 69, 71, 71, 69 on four clean AArch64 boots with the private two-origin room responses described [above](#canceling-an-adaptive-startup). A healthy start and exit preceded a one-minute warm period. Every 16 seconds, enter the room, interrupt a delayed playlist or a delayed first segment, wait for the original card, then press OK immediately on a healthy stream. Use delays of 0.15, 1.75, 3.70, 4.40 and 5.30 seconds after observing the first delayed request for each kind. Compare two pictures 1.55 s apart and exit. Collect foreground main-process PSS every five seconds through five minutes of idle time. No builds ran alongside these trials.

| Two runs per variant, median / P95 / maximum | 69 before combined cancellation | 71 with combined cancellation |
| --- | ---: | ---: |
| Back to original card, 20 observations in s | 0.55 / 0.59 / 0.60 | 0.56 / 0.59 / 0.59 |
| OK to three playback flags, 20 in s | 2.77 / 4.37 / 4.43 | 0.79 / 1.34 / 1.37 |
| PSS 1.5 s after the second Back, 20 in MiB | 188.54 / 203.15 / 204.09 | 192.31 / 204.73 / 207.74 |
| Warm PSS, 24 in MiB | 156.52 / 168.58 / 172.92 | 156.66 / 167.14 / 170.28 |
| Cycling PSS, 64 in MiB | 179.01 / 199.17 / 203.22 | 182.71 / 201.55 / 207.65 |
| Five minutes idle, 120 in MiB | 177.49 / 177.89 / 204.14 | 181.53 / 183.97 / 183.98 |
| Last minute, 24 in MiB | 173.65 / 177.89 / 177.89 | 180.31 / 183.97 / 183.97 |
| Last minute minus warm, per run in MiB | +13.05, +21.38 | +27.31, +20.82 |

Every replay had a changing picture, original process and correct focus on exit. Media flags cleared in every idle sample. The longest sample interval was 5.19 s. No matching app incident was found. There were five cleanup timeouts and 13 duplicate first-segment fetches on the healthy replays in 69, zero of either in 71. Four requests in 69 and two in 71 reached the delayed route more than 50 ms after Back dispatch. All preceded restoration of the card. Card restoration marks the end of the cancellation window here.

The smaller replay delay reproduced with reversed order. Last-minute PSS changed from 169.41 to 183.97 MiB in the first pairing and from 177.89 to 176.64 MiB in the second. Exit memory is sensitive to the run. This comparison supports faster replay with no consistent reduction in PSS. Next repeat the interruptions through the unmodified cast receiver using the two release packages.

## Delivery verification · 1.0.1 build 72

The release source is `0425c36b05914174951c90c5eae6d269e6cc793a`. Exported that commit with `git archive` to a clean directory. Ran the two [documented builds](../README.md#check-and-build) in order on 2026-12-30. Used Docker on Apple Silicon, the linux/amd64 builder, Vega 2.0.15159 and Amazon Shaka 4.16.13-r1.2. Both passed strict application checking with 44 pinned dependency diagnostics, VPT validation, metadata, production Hermes entry, ELF and native module checks, notices and all 14 digest entries. Checked each SHA-256 file in the build output and again in the local distribution directory.

| Package | Bytes | SHA-256 |
| --- | ---: | --- |
| `bilibili-vega-1.0.1-72-armv7.vpkg` | 1,996,855 | `f76a6dc17ebf1b6813671a90b47c82fa7d62d2cc6528627d7ec60172b77ed85d` |
| `bilibili-vega-1.0.1-72-aarch64.vpkg` | 2,036,428 | `105ef13b3cf255682fdd9a3d61fc4308433b9064c29617d83aae77f12fb5ef7b` |

Compared the local copies byte for byte against the exported build outputs. Repeated VPT validation and unpacked both in a disposable SDK container. Inspected 18 files including signature metadata per target. A raw credential pattern matched a locale followed by adjacent bytes in Hermes storage. The SDK compiler's `-dump-bytecode` listing confirmed that the match crossed string boundaries. File names and payload checks found no outstanding credential, development host path, signed URL or private artifact match.

The JS bundles differed between targets. The Vega module serializer hashes absolute paths for local modules. Recreated all 59 differing IDs with the first 20 hexadecimal characters of each source path's SHA-256. After substituting the relative names and the temporary build root for comparison, the two Metro payloads matched byte for byte. All 15,851 Hermes string table records also matched as a multiset. The packages were left intact. Other target differences were confined to the native library and SDK metadata.

The host command `node --require ./tools/register.cjs --test tools/mp4-seeks.test.cjs` passed all three FFmpeg checks. No device or account was used. Next verify the AArch64 package on clean simulators and compare it with earlier builds.

### Interrupting a slow stream on the release receiver

Used the [two synthetic origins](simulator.md#two-live-origins) and unmodified AArch64 releases in the order 64, 72, 72, 64. Each test used a fresh guest. Delay the playlist (`tier`) or primary media segments (`chunks`) for 17 s. Warm up with a working cast, exit and wait one minute. Start a delayed high-tier cast every 20 s. Interrupt at approximately 1.1, 2.3, 4.0, 5.0 and 6.1 s after sending the URI. Repeat each time with Stop and Back, alternating their order. Require the same card, zero media flags and an empty transport with a cleared clock. Immediately play the healthy second origin, record three flags, compare two pictures 2.65 s apart, check the clock and stop. Sample another five minutes after the cycles. Both tier labels serve the same 56-second loopback test media.

| Main-process foreground samples, median / P95 / maximum | 64 playlist | 72 playlist | 64 segments | 72 segments |
| --- | ---: | ---: | ---: | ---: |
| Time to clear, 10 in s | 1.45 / 1.51 / 1.51 | 1.44 / 1.51 / 1.51 | 1.44 / 1.53 / 1.53 | 1.39 / 1.51 / 1.51 |
| New URI to three flags, 10 in s | 3.34 / 4.03 / 4.03 | 0.53 / 0.56 / 0.56 | 3.18 / 3.82 / 3.82 | 0.54 / 0.56 / 0.56 |
| Cleanup timeouts | 10 | 0 | 10 | 0 |
| Warm PSS, 12 in MiB | 152.03 / 170.82 / 170.82 | 153.86 / 173.08 / 173.08 | 154.28 / 173.44 / 173.44 | 162.73 / 169.00 / 169.00 |
| Cycling PSS, 40 in MiB | 177.76 / 190.71 / 206.32 | 168.75 / 197.04 / 200.90 | 166.37 / 191.92 / 194.48 | 178.27 / 203.51 / 207.85 |
| Idle PSS, 60 in MiB | 183.68 / 183.68 / 206.41 | 171.50 / 171.50 / 178.66 | 174.48 / 174.48 / 174.48 | 180.51 / 180.51 / 180.51 |
| Last minute minus warm, MiB | +31.65 | +17.64 | +20.20 | +17.78 |

All 40 interruptions occurred while the receiver reported `TRANSITIONING`. All 40 replays had changing pictures, three seconds of progress, correct focus and the original process. The pooled delay for 20 replays on each version was 3.20 / 3.89 / 4.03 s on 64 and 0.54 / 0.56 / 0.56 s on 72. This includes the time to send both transport commands. It is a playback readiness proxy. No idle flags or matching incident. Maximum sample gap 5.08 s. On 72 the playlist case used less memory while the segment case had higher cycling PSS and a higher starting point. There is no general memory saving across these workloads.

For each profile on 72, also ran `node tools/simulator-cast.cjs room 1 10000 wait 2 stop status room 2 250 wait 3 status wait 3 status stop wait 1 status`. The receiver reported no media, then playback at 3 and 7 seconds, then no media again. Next exercise live sources independently of the controlled inputs.

### Public recommendations and one unresolved upstream connection

On build 72, five of six recommendations reached changing pictures. The first did not play. None of the six cards matched the saved lists from the earlier comparisons. For the five successes, the observed startup time was 2,851 / 3,801 / 3,801 ms and PSS at the opening check was 179.1 / 193.3 / 193.3 MiB. Two rooms supplied 10000 and three supplied 250. Back restored all six cards. All media flags were clear at the first zero observation, 1.25 / 1.26 / 1.26 s. Corresponding PSS was 181.15 / 194.10 / 194.10 MiB. No matching incident.

Rechecked the same first recommendation by card identity, then chose Retry. Both ended with Retry focused and no media flags at 32.95 and 33.31 s. The panel showed 10000 and both line numbers. A separate host lookup of the recommendations list returned HTTP 412. It provided no match. Used the built-in public live search for an exact title and author match on an isolated build 81 exported from the release source. This temporary package added a text input adapter for the test remote and classified numeric errors, HLS format, tier and line. It did not change playback decisions. It passed strict checking, VPT and 14 entries. Its AArch64 SHA-256 was `9d01f62aa0edcc225b6fd9eebe5c8dfe72e0a0bac06cd68326d2853f831d961f`. Excluded it from release assets.

- All four selections offered only TS HLS, tier 10000, on two lines. Attempts alternated 1, 2, 1, 2. Each ended with Shaka 1003 on the top-level playlist. Retry appeared at 34.56 s. No matching app incident.
- On build 64 direct entry of the same room gave Timeout and Retry at 35.18 s, no active flags or matching incident.
- Outside the simulator a fresh guest playback request with the app headers and production stream selector returned HTTP 200, API success, live status and the same two choices. Both playlist requests timed out independently after 20.00 s without receiving response headers. This room remained a playback failure on the test network. There was no alternate tier or successful path to reproduce a client regression. The observations do not identify the cause beyond the client.

Next sample public search and category results. Keep source availability failures in the denominator.

### CS2 search, quality and manual line changes

Used a separate release 72 guest and the six cards returned by a CS2 search. Five had moving pictures, with startup 3,428 / 4,304 / 4,304 ms and PSS 180.8 / 193.7 / 193.7 MiB at the opening check. Two panels showed 10000 and one showed 250. Two panel reads missed the tree. Back restored all six cards. The first clear media sample was at 0.94 / 1.26 / 1.26 s with 181.7 / 194.6 / 194.6 MiB. No matching lifecycle incident.

The first result differed from the failing recommendation. It ended at Retry initially and again at 34.06 s. On the next clean diagnostic guest, the identical public title and author moved to slot three. Build 81 recorded TS HLS 10000 only and top-level playlist timeouts on lines 1, 2 and 1 before the room reported that it had gone offline. A separate guest API read then returned live status zero. No lower tier was offered in those responses.

| Release 72 foreground check | Seconds | Samples at 4 Hz | All three flags | PSS in MiB, median / P95 / max | Audio windows with signal |
| --- | ---: | ---: | ---: | ---: | ---: |
| Manual Original, supplied 250 on line 1 | 168 | 672 | 672 | 188.3 / 191.6 / 191.9 | 6/6 |
| Same room, Auto then switch to line 2 | 96 | 384 | 312 | 192.9 / 196.4 / 196.4 | 3/3 |
| Same room, switch again through end of broadcast | 140 | 560 | 77 | 194.6 / 194.6 / 194.8 | 1/5 |
| Another active room, 10000, switch to line 2 | 128 | 512 | 465 | 205.9 / 213.5 / 213.7 | 3/4 |
| Fresh release guest, matching diagnostic control, 250 on line 2 | 136 | 544 | 544 | 187.8 / 191.1 / 191.4 | 5/5 |

- During manual selection the panel kept the requested 10000 and reported the temporary 250 with an advancing clock from 12 to 180 s. No higher tier became available in that interval. After switching to line 2 there was a 9.46 s zero-flag gap, one unchanged picture pair and an automatic return to line 1. The menu opened and closed ten times. Up to focus took 120 / 268 / 268 ms and Back took 323.5 / 525 / 525 ms, including the input and polling overhead.
- On the second switch to line 2 the broadcast ended. There were no flags from 19.80 s onward and the UI showed the offline message in the last 30 panel samples. The four later audio windows were silent. Manual Retry still showed offline. Back restored the card.
- The 10000 room had a 9.00 s zero-flag interval after a line change. Playback recovered automatically on line 1. The clock reached 114 s. All five picture pairs changed. One of four system sound windows had no signal. These two interruptions are relevant to viewers even though neither required a restart.
- A different active CS2 stream in diagnostic 81 on line 2 supplied 250 with 536/536 full samples, five moving pairs and signal in all five audio windows over 134 s. Entered the same public room by number in a fresh 72 guest. The picture started in 2.32 s on line 1. Selected line 2, observed the final table row, six changing pairs and a clock advancing from 13 to 148 s. This rules out a general inability to switch lines. It does not establish continuous service on every route. No matching app incident in either guest.

Next measure extended live playback. Separate source availability, motion, audio activity and resource flags. A flag alone cannot establish sound or frame continuity.

### Build 72 live endurance and a release blocker

Do not publish build 72. Two more CS2 category checks used separate guests, one-second media state reads, five-second memory samples, one central image pair per minute and occasional system audio windows. Original is a service quality label. Source frame rate and bitrate were unknown on the live panels.

- On the first guest, selected a result labeled as an event, requested 10000 and received 250. In 1,800 seconds all 1,801 reads had three flags and the same process. Every one of seven sound windows had signal. Of 30 image pairs, 29 exceeded the 0.03 motion threshold. One difference was 0.02 with an advancing clock on either side. The ten chat observations showed a connection and messages. The stats panel ended at 1,823 s with no observed drops. The source stayed at 250 on line 1.
- PSS in MiB, median / P95 / maximum, was 195.2 / 201.6 / 203.0 over 361 samples. The ten-minute phases each had 120 readings. Overlays off gave 191.5 / 195.4 / 197.4, danmaku gave 194.7 / 197.8 / 197.9 and chat gave 199.2 / 202.6 / 203.0. First and last minute medians were 195.7 and 199.8 MiB. Longest interval 5.03 s. No increase in full memory pressure.
- Home cleared the flags by 1.84 s. The last background reading at 58.11 s was 178.3 MiB, still over budget. A minute away and relaunch gave a moving picture in the same process with three flags at 2.70 s. A further 96 s had 384/384 full reads, four moving pairs, three audio windows with signal and 194.45 / 196.30 / 196.60 MiB PSS. Back restored the event card. No matching incident.
- On a fresh guest, two category results opened at 250. The test driver sent an extra Back while waiting for a flag to clear. Re-entered CS2 from its parent category before testing a third room at 10000. The long test stopped when Retry replaced playback by 129 s. Of 130 one-second reads, 53 had three flags and 56 had none. The first sound window was silent. The last screen showed Timeout. Returned to the original card and opened it again. A moving picture took 3.28 s but the 172-second check ended at Retry again. Only 283 of 688 quarter-second checks had three flags. There were 378 zero-flag samples and just three of six sound windows with signal. PSS was 210.3 / 216.0 / 218.5 MiB. No app incident. A reproducible interrupted stream blocked release.

### False buffering on an advancing live stream

Private AArch64 diagnostic 82 added numeric samples to 81 at the network, clock and retry boundaries. Same Shaka preparation and playback decisions as 72. Strict gate and 14 VPT entries passed. SHA-256 `f1b041fe91e62c50f99400d5338eec36c2ced426d3683520880dd426a3190c76`. Matched the same public title and author through live search. At 10000 the 190-second run ended at Retry. Of 760 quarter-second samples, 351 had three flags and 358 had none. Three of six sound windows contained signal. PSS 186.5 / 195.2 / 196.0 MiB. No matching incident.

Two consecutive attempts reached the clock monitor's stall path on sample 16. The times went from 4.63 to 18.33 s and from 4.63 to 18.36 s after the initial zero. Shaka still reported buffering at every sample, even though 14 of the 16 per attempt had native ready state 3 and forward progress. Both fMP4 attempts had loaded successfully. The subsequent TS playlist timed out. Unnecessary rotation discarded a working stream and eventually exhausted retries.

Replayed the available numeric observations offline against `0425c36`. Four sequences tripped the old recovery rule at 16, 16, 24 and 21 observations. Two new mock-clock player checks failed because the player requested a replacement before it should have. A candidate ignores the Shaka signal only while the native player has future data and its clock moves forward. It preserved all four sessions on replay. The same tests verify a later genuine freeze and an upgrade probe after 45 stable seconds. Local type checking and 13 + 81 + 24 tests passed. Next compare the identical public room with the same diagnostic and the release package.

Private 83 repeated the 82 diagnostics with only the recovery change and tests. Strict checking, VPT and the 14-entry check passed. AArch64 SHA-256 `ead856f5576d92eb609c1cb6c79093a6475eaf93a7dcffd186ed30e20687f2d1`. Used the same public room by number, tier 10000, automatic mode and first line. The following intervals used the same 190-second measurement script on clean guests. The network and live program could change.

| Interval | 82 original rule | 83 corrected rule |
| --- | ---: | ---: |
| Three flags / partial / zero, 760 reads | 351 / 51 / 358 | 721 / 39 / 0 |
| Changing pairs, 32 s apart between checks | 3/6 | 6/6 |
| Audio windows with signal | 3/6 | 6/6 |
| Main PSS, median / P95 / maximum in MiB | 186.5 / 195.2 / 196.0 | 182.4 / 189.1 / 190.2 |
| Last check | Retry | Playing, clock 207 s |

The 83 diagnostic stayed on a single source. At the first read after the measurement, 161 of 206 one-second observations had native ready state 3 with Shaka buffering. Replaying those same samples caused the old rule to rotate at 16 and the new rule to keep playing. There were short interruptions, including three successive-clock comparisons with no advance among the first 218 intervals. The picture and audio probes do not establish uninterrupted frame delivery. No matching incident. Both diagnostic packages remain private. Next build and repeat on an uninstrumented release.

## Delivery verification · 1.0.1 build 84

The only production behavior change since 72 is `5ab3040`, the correction to live buffering detection. The release input is `49a2f32921d1bfa1764fc410e6f7f77f1e2881ab`. On 2026-12-30, exported that exact commit with `git archive` and ran both [Docker builds](../README.md#check-and-build) sequentially with the same SDK and host as 72. Both passed strict application checks with 44 pinned vendor diagnostics, VPT third-party validation, version and manifest comparison, production Hermes and native module checks, ELF architecture, notices, all 14 digest entries and SHA-256 verification. Only these two packages and their adjacent `.sha256` files are candidates for the public release.

| Package | Bytes | SHA-256 |
| --- | ---: | --- |
| `bilibili-vega-1.0.1-84-armv7.vpkg` | 1,998,116 | `14694f305a766e8bbca0e494522173daae5b4990ecc6a7a633ef04c4decb5daf` |
| `bilibili-vega-1.0.1-84-aarch64.vpkg` | 2,036,947 | `a6c1892e151d2695994c1f782c9f50ca10f316d9c4f67a9091fab651ea34e854` |

Repeated the [independent binary inspection](#delivery-verification--101-build-72) after building. The copies and sidecars compare byte for byte. Inspected all 18 unpacked files per package, confirmed the same language identifier boundary, reproduced 59 path-dependent module IDs per target and matched all 15,851 Hermes strings. Normalized Metro outputs matched. No remaining flagged payloads. Simulator checks below use fresh AArch64 guests. The ARMv7 binary has never been installed as part of this work.

### Live interruptions on build 84

Reopened the same anonymous public CS2 room by number on a clean simulator. The default automatic mode received 10000 at all four quality checks. Off, danmaku and chat each ran for ten minutes. Used the [build 72 procedure](#build-72-live-endurance-and-a-release-blocker). The room was still playing after half an hour, but recovery interrupted the program repeatedly. **Hold this build.**

| Period | Main PSS samples | Median / P95 / maximum in MiB |
| --- | ---: | ---: |
| Overlays off | 120 | 198.0 / 214.4 / 215.7 |
| Danmaku | 120 | 212.3 / 220.8 / 224.6 |
| Chat | 120 | 238.7 / 246.4 / 250.3 |
| Full run including the endpoint | 361 | 213.0 / 242.6 / 250.3 |

- Same process at all 1,801 one-second observations. Three flags at 1,417, partial at 302 and zero at 82. Six zero-flag intervals lasted 11 to 15 consecutive reads. The native player initialized eight times before Home. The live timer restarted several times. The last panel showed line 2 of 2 and 335 observed drops. These flags are a playback-state proxy. They cannot measure exact frame or stall duration.
- First and last minute median PSS was 182.0 and 247.1 MiB. USS 187.1 / 216.7 / 224.4 MiB overall. No increase in full memory pressure. The scenes and source changed over time. In particular, the final ten minutes include a recovery. This sequence alone cannot isolate the cost of chat.
- Of 30 picture pairs, 28 passed the motion threshold. All seven short output checks had signal. Chat showed a connection at all ten checks, with messages at four. Intermittent checks missed some of the interruptions visible in other observations.

Home cleared the media flags by 0.65 s. A minute away left 204.2 MiB in the last background sample. Automatic return in the same process took 3.33 s. A subsequent 96-second sample on line 1 gave 379/384 full observations and five partial, four moving pairs, three sound windows with signal, no process change and 241.0 / 244.6 / 245.5 MiB PSS. The clock advanced 95 s between endpoints. Two of the 25 UI reads did not expose a clock. Back restored the card and cleared the flags. No matching app incident. Next isolate the short live segments using a fixed local timing pattern and repeat the public room.

### Short live segments and repeat downloads

The 10000 fMP4 source offered two lines with eight segments, four roughly one-second fragments followed by a roughly 0.17 s fragment in the measured pattern. There were no low-latency parts. Across 277 responses larger than 100,000 bytes on diagnostic 83, 57 below 500,000 bytes took 497 ms on average and the other 220 took 929 ms. Mean service time of 840 ms plus player overhead leaves little margin when one segment represents 833 ms on average. No payloads, links or room identifiers in the repository.

Diagnostic 85 used the same playback code with an isolated six-card fixture and a prefetch setting for the original fMP4 tier. Strict check, 14 package entries and VPT passed. Private AArch64 SHA-256 `00965360545676e0a59e324267156f68d9bc319ad07c0d2d2ac3e04e2a797ad8`. An eight-minute sample of the public room with a prefetch limit of two stayed on line 1 at 10000, 1,841 full and 79 partial reads, zero missing flags, 16/16 moving images, 15/15 sound windows and 183.1 / 192.0 / 193.3 MiB PSS. Six UI reads were blank. Two one-second clock pairs advanced at most 50 ms. A repeated response size alone cannot prove a duplicate download.

For the local control, generated a 250 s 1080p60 AVC test pattern with FFmpeg, 7.8 Mbps target, AAC tone, maximum GOP 60, forced an IDR every 250 frames and used 0.15 s fMP4 HLS cuts at keyframes. Checked 300 fragments including 60 short ones. Served a rolling eight-fragment window on loopback with two simulator reverse routes. Each manifest waited about 30 ms. Each segment waited the corresponding size-class delay in recorded order, less 15 ms for transfer. Concurrent requests each had an independent delay. This tests request latency without a shared throughput limit. Used a clean simulator per row. Timed 152 s at the quality menu. The server counted requests from open through exit, so its window includes startup and varies by a few seconds. The deeper start uses the existing recovery settings of five segments, a one-second safe seek offset and standard latency mode.

| Start and prefetch limit | Full / partial / zero of 608 | Clock advance in s | PSS median / P95 / maximum in MiB | Segment requests / repeated indices |
| --- | ---: | ---: | ---: | ---: |
| Default, 0 | 576 / 32 / 0 | 150 | 167.2 / 171.2 / 171.9 | 196 / 0 |
| Default, 2 | 596 / 12 / 0 | 149 | 169.8 / 173.6 / 174.1 | 212 / 7 |
| Deeper, 2 | 607 / 1 / 0 | 152 | 171.7 / 174.1 / 175.6 | 233 / 33 |
| Deeper, 0 | 563 / 45 / 0 | 147 | 166.5 / 174.0 / 174.8 | 195 / 1 |

All four had 6/6 moving pairs, 5/5 output windows with signal and no process replacement or matching incident. Back returned the card and cleared the flags. The server counts stayed fixed through the subsequent incident checks. Only the last row had a canceled transfer. Changing the start alone was insufficient. The best playback result also redownloaded 33 fragments. In the pinned player, an HLS refresh replaces overlapping segment objects while prefetch looks them up by object identity. Next test reuse on an exact match within the current stream. Keep the request count, cancellation, timing, media and memory comparisons separate.

### A full buffer can still stall

Diagnostic 87 tested a single operation per unchanged fragment in the existing per-stream prefetch map. The first build stopped on Closure's union inference for destructured map entries. Iterating over keys preserved the type check. The isolated identity test, strict check, VPT and 14 package entries passed. Private AArch64 SHA-256 `29aa9221c258049dcee57300dd0f2f0666fd3229c76ea76030f9ace2ddbfd5d8`.

- Repeated the deeper start with limit two on the local feed. 202 media requests, all distinct and consecutive. Maximum of two simultaneous transfers. All 608 reads full, 152 s clock advance, 6/6 moving pairs and 5/5 sound windows. PSS 171.6 / 175.2 / 176.4 MiB. Returned to the same card with zero flags and no subsequent requests.
- Ten minutes in the original public room gave 2,051 full and 349 partial reads with no zeros and no automatic line change. 19/20 image pairs changed and 18/19 audio windows had signal. At 256 s both checks failed together. Although the clock advanced 600 s between endpoints, this included jumps as large as 5.18 s between successive numeric observations. PSS 203.7 / 215.7 / 217.5 MiB. No matching incident.
- A subset of the stalls occurred with two or more rounded seconds buffered. Native readiness dropped at playback times 246.013, 250.180 and 254.346 s, spaced like the 250-frame fragment cycle. The filtered log recorded flushing and discontinuity events near the drops. Next compare how HLS places the same fMP4 fragments on the media timeline. This result rules out a pass based on the clock endpoints or on the synthetic source alone.

### Choosing the original-tier playback fix

Private AArch64 diagnostic 89 isolated the timeline settings on the same public room. Strict checking, VPT and the 14-entry comparison passed. SHA-256 `8dde3db5e874831a2e87260a2883475622b300e22d0199167c5f4b769accb76a`. Disabling HLS sequence mode received fragments on both fMP4 lines without starting the clock. Retry appeared at 35.63 s. Rejected. The longer delay that worked well on synthetic video also failed the [public sound and picture check](#a-full-buffer-can-still-stall). Kept the normal startup settings and the existing separate recovery settings.

With one fragment ahead and reuse across playlist refreshes, the same guest procedure gave the following results on two new simulators. These were different moments in the broadcast, so PSS and startup times are descriptive. No foreground process changes or matching incidents.

| Public interval | First picture probe | Full / partial / zero | PSS median / P95 / maximum in MiB | Motion / sound checks |
| --- | ---: | ---: | ---: | ---: |
| 320 s | 3.73 s | 1,275 / 5 / 0 | 174.6 / 181.4 / 182.0 | 11/11 and 10/10 |
| 441 s before stream end | 4.58 s | 1,742 / 22 / 0 | 185.5 / 192.0 / 195.0 | 13/14 and 12/14 |

The first clock advanced 319 s without a seek. On the repeat, the picture pair at 288 s had little motion and two audio windows at 320 and 352 s were silent. The clock and transfer samples continued. These checks alone cannot attribute the silence to the program or the player. At 441 s the media flags cleared. The UI reported that the room had gone offline. A separate anonymous room status check returned broadcast state 2. The final 796 reads of the scheduled 640 s are excluded from playback results. They stayed clear through the end screen.

Repeated the [timed local source](#short-live-segments-and-repeat-downloads) with the default start. The initial control used 85, the two matched samples and final control used 87. The new lookup is inactive with prefetch off. Each row used a separate guest, the same delays and 608 quarter-second reads. The first picture probe measures until a usable screen sample, including polling and remote overhead.

| Setting | First picture | Partial / zero | Longest reduced interval | PSS median / P95 / maximum in MiB | Media requests / repeats |
| --- | ---: | ---: | ---: | ---: | ---: |
| Off | 3.35 s | 32 / 0 | 1.50 s | 167.2 / 171.2 / 171.9 | 196 / 0 |
| One ahead with reuse | 2.65 s | 3 / 0 | 0.50 s | 169.5 / 172.9 / 173.4 | 202 / 0 |
| One ahead with reuse | 2.60 s | 7 / 0 | 0.50 s | 170.3 / 174.1 / 174.5 | 200 / 0 |
| Off | 3.40 s | 30 / 0 | 1.50 s | 168.1 / 172.4 / 173.1 | 196 / 0 |

Each run passed all six motion and five sound probes. All returned to the selected card, cleared the flags and stopped sending requests. There were no matching app incidents. The prefetch limit governs Shaka's per-stream map. It does not cap all network activity. The server briefly saw three concurrent media requests, including one outside that map. Accepted the roughly 2 MiB median PSS cost to reduce the repeated interruptions. Enable this only for fMP4 rooms where the service actually supplies 10000. Other tiers, TS, cast and VOD retain their previous settings.

On `a338843`, the new playback policy and identity tests failed at zero prefetch and the missing lookup. After the fix, the five focused checks and `npm run typecheck && npm test && npm run test:client && npm run test:soak` passed with 44 pinned diagnostics and 13 + 82 + 25 tests. Next build the release, repeat extended playback on another available room and check the rest of the client.

## Delivery verification · 1.0.1 build 90

Source input `c1577146cb0d9e60fbe632bc85cf614e73cb1aaf`, including `dc5886d` for original-tier live requests. Exported by commit with `git archive` on 2026-12-30. Same Apple Silicon host, pinned linux/amd64 Docker build image, Vega SDK 2.0.15159 and Amazon Shaka 4.16.13-r1.2 as earlier. Ran the [two release commands](../README.md#check-and-build) sequentially, ARMv7 then AArch64. Both passed strict application checks, release and architecture verification, VPT validation, manifest and module checks, 14 digest entries and adjacent SHA-256 comparisons.

| File | Bytes | SHA-256 |
| --- | ---: | --- |
| `bilibili-vega-1.0.1-90-armv7.vpkg` | 1,998,854 | `f1c354af1638a1c9f09c34649b49ded14226ea1b638ff92deb1eead01c29ea60` |
| `bilibili-vega-1.0.1-90-aarch64.vpkg` | 2,038,923 | `154e734a97cdd4af5bd252ad8ee346ce616140e049b9f0d7092e30465a3e279a` |

- `sh docker/check.sh` passed formatting, strict application types with 44 pinned vendor diagnostics, and 13 + 82 + 25 tests without skips. On the host, `node --require ./tools/register.cjs --test tools/mp4-seeks.test.cjs` passed 3/3 with FFmpeg. The pre-push review covered 113 local commits, 123 files and 376 intermediate blobs at this checkpoint. Remote main still at `0c2718a`, read-only upstream at `425a121`.
- Repeated the independent release inspection. The first scan stopped on a changed match spanning the Slovak locale and neighboring packed strings. Checked the compiler dump against the raw byte ranges on both targets. The 46-byte sequence spans separate literals already present in 84. No single literal contained the match. Repeated the scan with that exact sequence and both reviewed bytecode hashes pinned. All 18 files per package passed. After deriving 59 path-dependent module IDs per target, all 15,852 strings and the normalized Metro bundles matched. The local packages and sidecars matched the archive outputs byte for byte.
- The following release tests use the AArch64 package from this table. Every clean install uses a dedicated simulator with an absent target and simulator-only selection. No physical installation or real account activity. The SDK, generated player, test builds and raw measurements stay local. The public deliverables are source and the two packages with their individual checksums.

### Build 90 CS2 category and Home

Used the same sequence and sampling intervals as [build 84](#live-interruptions-on-build-84). The fourth card was tagged as an event in its public text. First usable screen sample at 3.01 s. The automatic quality request received 250 on line 1 throughout. Before Home the player initialized once. One reported frame drop at the end, with unknown live source frame rate and bitrate. This result does not certify a frame rate.

| Phase | Samples | Main PSS median / P95 / maximum in MiB |
| --- | ---: | ---: |
| Off | 120 | 183.0 / 191.8 / 193.0 |
| Danmaku | 120 | 188.4 / 194.6 / 194.8 |
| Chat | 120 | 189.7 / 193.9 / 195.1 |
| Full 30 minutes including endpoint | 361 | 188.6 / 192.6 / 195.1 |

The same process had three media flags at 1,800 of 1,801 one-second reads and two at the remaining read. All 30 image pairs moved and all seven output windows had signal. Chat connected at all ten checks and six included messages. USS 160.0 / 164.0 / 166.4 MiB. First and last minute PSS medians 180.7 and 190.3 MiB. Longest sample interval 5.03 s. No increase in full memory pressure.

Home cleared the flags by 0.66 s. The final background observation was 179.2 MiB after close to one minute. The same process reached three flags at 1.86 s on return with a moving picture. A further 96 s included a switch to line 2 and one timeout marker. The clock reset between the 8 and 12 s checks. Of 384 reads, 345 were full, 35 partial and four zero. Four moving pairs and three sound windows with signal. PSS 194.0 / 196.2 / 196.5 MiB. Back restored the selected card and no active flags. No matching app incident. Next check the 10000 tier separately.

### Original quality on build 90

Another fresh simulator showed tier 250 on the first CS2 category result. Back returned to the card. Right and OK selected a different room. It supplied 10000 on line 1 at all four checks. First usable picture at 3.33 s. The room used to diagnose 84 had already ended. The programs, initial memory, chat traffic and network conditions differ. The timed local comparison above is the control for the setting itself.

| Phase | Samples | Main PSS median / P95 / maximum in MiB |
| --- | ---: | ---: |
| Off | 120 | 202.9 / 207.0 / 210.5 |
| Danmaku | 120 | 208.8 / 211.7 / 212.9 |
| Chat | 120 | 211.0 / 221.6 / 223.7 |
| Full 30 minutes including endpoint | 361 | 208.1 / 216.9 / 226.0 |

Three flags at 1,796 of 1,801 one-second checks. Five consecutive partial reads from 417 s, with discontinuities and a return to playing. No zero reads, process change or timer reset. All 30 pairs moved and six of seven sound windows had signal. The seventh window at minute 20 was silent. Later output had signal and the native logs showed no sink failure. The chat panel reported a connection on all ten checks without sampled messages. One empty accessibility tree resolved 256 ms later. The final panel showed 1,823 s and no observed drops. This is not a decoding or audio sync guarantee.

Main USS 180.2 / 189.0 / 198.1 MiB. First and last minute PSS medians 203.3 and 216.3 MiB. Longest interval 5.10 s. No increase in full memory pressure. Home cleared flags by 1.86 s, with final background PSS 204.7 MiB. After a minute the same process resumed automatically in 2.72 s. A further 96 s on line 1 gave 384/384 full observations, four moving pairs, three output windows with signal, a 96 s clock advance and 234.9 / 241.2 / 242.8 MiB PSS. Three menu reads were blank. Back restored the original card with zero flags. No matching incident. The background results in both long tests still exceed the platform budget.

### Repeated searches and a second live case

On build 90, used two clean AArch64 guests with the three-column grid. Opened six live recommendations and six CS2 search results, checking the quality menu and Back after each selection. Current recommendations did not match the six saved public controls. No matching incident, process restart or loss of the originating card in either group. Each exit reached zero flags.

| Group | Usable picture | First picture ms, median / P95 / max | Main PSS on open in MiB | Back to zero flags in s |
| --- | ---: | ---: | ---: | ---: |
| Live | 6/6 | 3,069 / 3,441 / 3,441 | 182.9 / 207.3 / 207.3 | 0.94 / 1.25 / 1.25 |
| CS2 | 5/6 | 3,695 / 6,125 / 6,125 | 181.5 / 200.5 / 200.5 | 0.63 / 1.25 / 1.25 |

The third search result reached Retry twice. The second attempt initialized the native player four times and reached Retry by 33.56 s. The fifth showed motion but lost media flags even in the initial brief check. Reopened it from the same grid. On line 1 at 10000, the next 192 s gave 399/768 full reads and 369 partial, one motionless and silent sample, and 260.4 / 271.1 / 272.9 MiB PSS. Only the original tier was visible. An automatic recovery moved it to line 2. A further 100 s included rotation back to line 1, 213/400 full reads, 44 zero reads and 258.9 / 272.7 / 275.1 MiB. The 32 s image and sound probes both failed together at one point. No increase in full memory pressure. Hold release for a matched retry and transport check.

### High-frame-rate case and a TS-only room

Used the public title and author to match both results again after the grid order changed. Diagnostic AArch64 91 repeated the release settings and sampled numeric timing fields from media headers in memory. It kept no media, signed links, raw app logs or account data. Strict checks, VPT and all 14 entries passed. SHA-256 `7e0df3b6e4311a48b4ccc21e5c085d380e66a2483172759d82d7f95200635408`.

- The third room was live and offered only TS tier 10000. Four tries alternating the two lines received no playlist. Error 1003 from manifest loading and Retry at 34.41 s. Independent anonymous host requests using the same service logic reached the room API, then both HLS playlist requests timed out after 20 seconds each. There was no media for the decoder. The same access limitation affected an earlier room. No local evidence for changing the retry deadline or the supplied hosts.
- The other room was AVC at 2560 × 1440. Repeated 30-sample fragments over 22,500 units of a 90,000 Hz clock indicate 120 source frames per second. This is an inference from the container, not a measured display rate. Only tier 10000 was offered. Some segments contained four such fragments. An 11-segment, 7.89 s public playlist included several 0.08 s segments. Of 147 media responses between 2.3 and 2.7 MB, the median took 1.783 s. Over a 192 s observation, only 287/768 reads had all three flags, 147 had none and four of seven image pairs moved. Both fMP4 lines played with interruptions. The TS fallback timed out.
- Private diagnostic 93 tested prefetch settings in that same public room. SHA-256 `f9c3330795f41991b3b47528af677f302cf23c47f9dc1893d8478d05fae3009a`. Same build gates. With limit four and a four-segment delay, 479/768 full, six zero and a reset clock. Only the first portion has internal timing observations. With limit three and the normal starting point, 472/768 full, 12 zero and a reset clock. These trials did not establish stable playback. Next separate transfer and playback limits using a synthetic 1440p120 source on the same simulator.

### Local 1440p frame-rate control

Encoded two 125 s AVC High Profile test patterns at 2560 × 1440 and a 20 Mbps target with FFmpeg, 48 kHz AAC and the same frame times for keyframes. At 120 fps used GOP 120 and a forced IDR every 250 frames. At 60 fps used GOP 60 and an IDR every 125 frames. With 0.07 s fMP4 HLS cuts both yielded 180 segments, including sixty 0.083333 s segments. FFprobe confirmed 120/1 at level 5.2 and 60/1 at level 5.1. The encoder chose different profile levels. The clip is independent of the original program.

- On diagnostic 93 in the live room path with limit two, removing network delays gave 241/352 full flags, 111 partial, 3/4 motion and 3/3 sound checks. The median time to receive a roughly 2.5 MB segment was only 38 ms. Simulating the observed small and large segment delays gave 164/352 full flags, 188 partial, 2/4 motion and 3/3 sound checks. The first run already had playback problems, so higher download concurrency alone cannot solve them.
- Switched to the uninstrumented release receiver with no added segment delay. Used a complete VOD playlist and a rolling ten-segment playlist of the same fragments. Cast does not enable the live room prefetch setting. Used opposite visit order on the two builds. Each visit included a 7 s startup allowance and 64 roughly one-second observations spanning 63 s, followed by Stop and a five-second wait. The receiver clock has one-second granularity. Time jumps can hide live waits.

| Build | Playlist and source fps | Full reads / 64 | Clock advance in s | Main PSS median / P95 / maximum in MiB |
| --- | --- | ---: | ---: | ---: |
| 9 | Complete 60 | 64 | 62 | 259.1 / 263.1 / 263.9 |
| 90 | Complete 60 | 64 | 63 | 234.9 / 240.1 / 240.1 |
| 9 | Rolling 60 | 64 | 62 | 213.5 / 216.4 / 216.4 |
| 90 | Rolling 60 | 64 | 63 | 203.6 / 207.1 / 207.7 |
| 9 | Complete 120 | 43 | 49 | 268.9 / 274.5 / 275.4 |
| 90 | Complete 120 | 41 | 49 | 230.4 / 236.9 / 238.5 |
| 9 | Rolling 120 | 35 | 61 | 205.5 / 210.1 / 211.9 |
| 90 | Rolling 120 | 39 | 63 | 229.0 / 237.8 / 237.8 |

The 60 fps visits had all four motion checks. Each 120 fps visit had three. All four audio windows per visit had signal. No increase in full memory pressure, transfer abort or matching app incident. Stop cleared every visit. The rolling 120 fps PSS is higher on 90, where it followed three other plays. Compare order before attributing it to the release. The same 120 fps issue occurred with local media on the previous public version. Amazon's [Vega media overview](https://developer.amazon.com/docs/vega/2.0/media-player) lists AVC at 4K60 and recommends checking playback capabilities on the target. That listing does not establish 1440p120 support. Next query the simulator and repeat in the opposite order.

The reverse order used another clean simulator per version with the same source, duration and collection script.

| Build | Playlist and source fps | Full reads / 64 | Clock advance in s | Main PSS median / P95 / maximum in MiB |
| --- | --- | ---: | ---: | ---: |
| 9 | Complete 60 | 64 | 63 | 251.4 / 253.8 / 255.4 |
| 90 | Complete 60 | 64 | 63 | 243.3 / 245.7 / 245.9 |
| 9 | Rolling 60 | 64 | 63 | 213.5 / 217.6 / 217.6 |
| 90 | Rolling 60 | 64 | 62 | 203.7 / 208.1 / 208.2 |
| 9 | Complete 120 | 41 | 49 | 237.9 / 249.3 / 249.6 |
| 90 | Complete 120 | 45 | 49 | 251.7 / 256.6 / 256.6 |
| 9 | Rolling 120 | 37 | 63 | 242.7 / 249.4 / 250.6 |
| 90 | Rolling 120 | 39 | 63 | 206.4 / 216.9 / 216.9 |

At 60 fps, all 512 state observations across both orders and versions had three flags. All 32 picture pairs changed. At 120 fps, the rolling median PSS on 90 was 206.4 MiB when first and 229.0 MiB when last. On 9 it was 205.5 and 242.7 MiB respectively. Order affects the result more than the difference between versions. The 49 s advance on a complete 120 fps playlist repeated across both orders and releases. All 64 output windows across both orders and versions had signal. No matching incident. Closed and verified idle media after each case.

Diagnostic 95 queried the W3C media capability API in a fresh simulator using the same AVC levels and a 20 Mbps input with AAC audio. Two attempts stopped on required properties of the SDK declarations. Supplied `hasAlphaChannel` and the audio fields. The final build passed strict checking, VPT and the 14-entry comparison. Private AArch64 SHA-256 `86558737a53d4699c7b03148e87e51b114f7b02fb343577c58409adc968d72b3`. The API reported support, with smooth and power-efficient flags false, for both frame rates. The bundled JavaScript adapter initializes the smooth flag before querying video decoders, so this flag cannot distinguish these cases. A separate codec-only query returned no maximum. Do not use this result to reject a playable stream.

The single-tier 1440p120 room remains a known limitation on this simulator. It offers no lower tier for the normal downgrade path. The transfer experiments could not fix the local 120 fps control. Do not raise prefetch globally or infer a physical decoder limit. Release code remains at build 90. Next verify the supported playback paths, interruptions, memory, remote behavior and release integrity.

### Build 90 release receiver

Repeated the [two interrupted-start tests](#interrupting-a-slow-stream-on-the-release-receiver) on clean AArch64 simulators. In the first playlist attempt, four replays passed. After Stop at 4.02 s on the fifth, the probe did not confirm playback within 18 s and missed its next deadline. The process survived and the final Stop cleared the transport. No matching incident. A later host check returned HTTP 200 for the healthy playlist and first fragment in under 3 ms each. That check cannot establish their state at the time of the miss. This incomplete run is separate from the two complete trials below.

| Median / P95 / maximum per complete trial | Delayed playlist | Delayed segments |
| --- | ---: | ---: |
| Stop or Back to idle, 10 in s | 1.44 / 1.53 / 1.53 | 1.45 / 1.53 / 1.53 |
| Healthy URI to three flags, 10 in s | 0.54 / 0.62 / 0.62 | 0.55 / 0.68 / 0.68 |
| Warm main PSS, 12 in MiB | 153.65 / 161.04 / 161.04 | 151.90 / 170.90 / 170.90 |
| Cycling, 40 in MiB | 177.06 / 195.65 / 205.18 | 174.81 / 194.58 / 197.29 |
| Five minutes idle, 60 in MiB | 167.76 / 167.76 / 167.76 | 171.19 / 171.19 / 171.19 |
| Last minute minus warm median, MiB | +14.11 | +19.29 |

All 20 replays had changing pictures, advancing clocks and the original process. Both runs ended with zero flags, the original card, no cleanup timeout and no matching incident. Maximum sampling gap 5.03 s. The repository command for each profile also reported empty transport, playback at 3 and 7 s, then empty transport again. A targeted check of the missed time follows.

In a fresh guest, stopped the delayed playlist at 4.035, 4.035 and 4.034 s and immediately sent a healthy stream after the transport cleared. All three replays reached three flags in 0.539, 0.563 and 0.548 s. Each advanced three seconds with a changed picture, returned focus and cleared the media state. The earlier timeout did not recur. Its cause remains unknown.

### Build 90 basic playback and handoff

The final release scope was reduced to everyday VOD, live playback, basic remote controls and a memory sanity check. No further application changes. The [two live sessions](#build-90-cs2-category-and-home) and the [receiver trials](#build-90-release-receiver) above used this exact simulator package.

On 2026-12-30, used the same AArch64 guest after the targeted trial. Searched for the public episode `ep32374` as a guest, opened it, returned to Continue Watching, then reopened twice. OK to a nonblank picture with three media flags took 2.523, 2.280 and 1.953 s (median 2.280, P95 and maximum 2.523). These measurements include the sampling delay. The first two picture pairs moved. The third pair had weak change, so the check also required movement and clock progress after resume.

- Canceled a four-step preview with Back. The original clock continued from 6 to 9 s. Repeated the preview and confirmed with OK, reached 57 s and reopened at 60 s. Pause reduced the flag count to one. After resume, the clock advanced from 62 to 65 s with a changing picture and all three flags.
- Back returned to the original card and cleared the flags. The process stayed the same. Main PSS was 163.9 MiB before the episode, 164.8 / 169.9 / 171.8 MiB at the three picture checks and 172.2 MiB after resume. The first read after Back was 172.6 MiB and the next six seconds later was 163.3 MiB, 0.6 MiB below the starting point. These are short spot checks, not a long-run memory bound.
- No physical installation, real account or social write. Keep TypeScript and C++. Device evaluation remains pending. The next cycle should prioritize background memory, 120 fps playback, TS source availability and the isolated replay miss. Defer fresh repetitions of the extended seek, rapid switching, browsing, migration and suspension comparisons. Their historical results apply to the builds named in each section.
- For release, run `sh docker/check.sh`, check both sidecar hashes, inspect the outgoing history, push only the reviewed main commit and verify its Checks run. Publish the two build 90 packages and their checksums on [GitHub Releases](https://github.com/yichuan-huang/bilibili-vega/releases/tag/v1.0.1). Verify the public tag and downloads against the local files. SDKs, test builds and raw measurements stay out of the repository.

## Background memory follow-up · 2026-12-30

Starting point `4ffa2de` on `perf/background-memory`, the published 1.0.1 build 90. The release used `c157714` with identical runtime code. Fetched the user and upstream branches independently. User main matched the release, and upstream main was still `425a121`. Work in local checkpoints, using only disposable AArch64 Vega simulators on Apple Silicon with SDK 2.0.15159. Keep physical installation and the Rust decision deferred.

1. Measure Home on the original JavaScript release input and build 90 with the same HLS media. Check that each process survives before comparing memory at later times.
2. Locate the largest remaining cost during playback and after suspension. Test one change at a time in private packages. Compare matched workloads and reverse order when evaluating the candidate.
3. Retain a change only with a repeatable improvement, stable media release, advancing playback and working navigation on return. Repeat real live playback separately, check VOD and run the project checks. Track the earlier high frame rate, playlist reachability and rare cast timeout cases separately.

### Home during the same 1080p60 cast

Verified the [historical JavaScript build 5](#historical-aarch64-migration-controls) and [build 90](#delivery-verification--101-build-90) against their recorded AArch64 digests before installing each on its own empty profile. Started `node tools/simulator-media.cjs` once. Used the [same loopback mapping and sender](simulator.md#reproduce-the-cast-checks), changing only the foreground app check and observation filter to `com.iori.bilibilitv.main` for the JavaScript control. Sent `play /tv.m3u8`, checked transport near 3 and 15.25 s and dispatched `inputd-cli button_press KEY_HOMEPAGE` at 16 s. Checked the main container in `vlcm dump-state rm` at 0.4, 0.85, 1.3, 1.9, 2.55, 3.8, 5.9 and 7.8 s until absent. Relaunched with `vlcm launch-app` after nine seconds. Repeated three times per profile. Measured visibility and compared process identity locally. Inspected the SDK ACR export for the matching app only.

| Main PSS in MiB, chronological | JavaScript 0.8.7 build 5 | 1.0.1 build 90 |
| --- | --- | --- |
| Immediately before Home | 168.52, 158.58, 157.59 | 166.56, 172.99, 187.75 |
| First background sample | 169.75, 160.03, 158.92 | 145.26, 151.69, 158.47 |
| Last sample near 7.8 s | No process on any attempt | 145.14, 151.69, 158.36 |
| Same process on return | 0/3 | 3/3 |

The original release input reported two media flags at 0.40–0.41 s in the background. The main container was absent at 0.85–0.86 s each time. All three matching incidents were `ReclaimMediaResource` with `onBackground:media-playback`. The initial readings exceeded the [background budget](https://developer.amazon.com/docs/vega/2.0/faq). There is no stable post-release PSS comparison against the original. A new process starts cold. The reports identify media ownership as the reason for termination.

Build 90 first reported background state with zero media flags at 0.405, 1.900 and 0.405 s. It retained its original process with zero media flags at each last observation, an empty transport on every return and no matching ACR record. All six casts had a running clock at the last check. The short synthetic cast does not reproduce a half-hour live session. Next measure the cost of native release and the existing allocator hint.

### Locating retained memory after Home

From separate archives of `4ffa2de`, built three private AArch64 packages with `docker compose run --build --rm -T -e VEGA_TARGET=aarch64 build sh docker/build.sh`. The only changes were the local build number, the same diagnostic hooks and the interventions below. All passed strict types, VPT, ABI and package verification. A temporary binding read only aggregate counts from the app's own `/proc/self/smaps` and `mallinfo2`. It sampled around native release, allocator trim and React unmount. Each scan adds work. Hermes supported `globalThis.gc` on this image. Heap counters were unavailable. The diagnostic changes stay outside the repository and release packages.

Reused the cast protocol above with three consecutive 1080p60 HLS inputs followed by one 4K30 MP4 (`/large.mp4`). All four successful plays per profile reached 14–15 s at the last position check. All 108 checks from 3 s onward had three media flags. All 12 returns retained the process, cleared transport and media flags and had no matching ACR incident. The table uses external main-process PSS in MiB at about 7.8 s after Home.

| Private build and SHA-256 | HLS in order | 4K |
| --- | --- | --- |
| 96, published policy · `becbe5d4455c2d94f1c91043c2a6dd1be2c1724feab6194c2efbd919e351ccf9` | 145.75, 151.39, 152.67 | 172.60 |
| 97, collect before the existing trim · `00e0784ef4bd829a1fd36e80bb62b1e94a393fcc1b044f7150ac3b0c98b1c9eb` | 142.08, 152.21, 153.89 | 157.05 |
| 98, collect and trim again after React unmount · `1f0e74feaa40c5303d1e06cb87fb9e35e61970d72d406171c4f8c462ffd3d8d8` | 139.82, 143.57, 149.11 | 149.23 |

On 96, the existing trim released about 13–14 MiB after native HLS teardown. On 97, early collection took 1.97–3.21 ms but the second and third HLS outcomes were no better. On 98, the two complete post-unmount samples dropped from 146.5 to 140.2 and 147.4 to 143.7 MiB in 2.42 and 2.50 ms. The second trim released about 0.4 and 0.1 MiB. The other two transitions lack intermediate readings. External sampling continued.

The first 98 profile had 24 audio sink error callbacks, two media errors and final positions of 0, 5, 5 and 8 s. The first failure preceded Home and any collection. Excluded this whole profile and reran the identical package on a new simulator, shown above. The cause is unresolved. Next compare the post-unmount policy against the shipped binary in both orders without the diagnostic hooks. Keep synchronous native teardown and the initial trim even if React never gets another turn.

### Compressed live chat batches

Measured the independent chat path against `571b300` (unchanged release code). On macOS with Node 24.24.0, ran the mocked WebSocket hook with Pako 2.1.0 and the project's `buffer/` implementation. Generated 440-byte version-0 chat records, compressed the concatenation with `node:zlib` and wrapped it as a version-2 command 5. Counted payload bytes copied by `Buffer.from(Uint8Array)` and `Buffer.concat` during synchronous dispatch. ArrayBuffer views share storage. These counts exclude the decompressor's own buffers, UTF-8 decoding, JSON objects and transport.

| Rows | Expanded bytes | Extra payload bytes copied before | After |
| ---: | ---: | ---: | ---: |
| 1 | 440 | 880 | 0 |
| 20 | 8,800 | 17,600 | 0 |
| 300 | 132,000 | 264,000 | 132,000 |
| 2,000 | 880,000 | 1,760,000 | 880,000 |

The old path copied each output chunk and then copied it again into the final buffer. Reuse the emitted views, joining once only when a batch spans chunks. The regression failed on the original extra copy. `npm run test:soak` passed 26/26 with the new assertion, including a split UTF-8 character, a short final view, the two queue bounds and rejection above 1 MiB. `npm run typecheck` passed with 44 known vendor diagnostics. This is a deterministic reduction in copying. No process PSS or playback speed gain is attributed to this change. The concurrent Home tests use cast fixtures without a chat socket.

### Home after leaving the player

Local change on top of `2c8dd96`. In private build 99 (`7dd94220c577770518ec3be02eeb88feba6fe3d937c19a20d0ff395810a8ef0c`), apply the late intervention only after playback. Keep the existing synchronous release and trim. Skip the optional hook if the app is already visible. Two clean guests, each with four HLS casts and two 4K casts using [this sequence](simulator.md#comparing-background-reclamation), reached 14–15 s on all 12 plays. All retained their process and cleared media and transport. HLS final background PSS was 135.80, 139.81, 142.14, 146.87 MiB in the first guest and 135.36, 139.04, 143.10, 149.31 MiB in the second. The 4K readings were 145.69, 154.34 and 151.03, 160.80 MiB.

The second guest also ran Back, 11 seconds in the library, then Home. The foreground trim at five seconds cleared the original flag, preventing collection on a later Home. The 4K sample fell from 235.07 to 186.72 MiB in the library and stayed at 186.84 MiB after Home. HLS went from 218.67 to 174.10 and stayed at 174.21 MiB. Both advanced normally. No matching incident.

Split the foreground and background work in `Root.tsx`. A trimmed session still qualifies at the next Home. Foreground playback, browsing and warnings do not call the collector. The additional delayed-Home assertion failed on the single-flag version. All 13 selected lifecycle tests passed after the change. `sh docker/check.sh` passed on Node 22 with strict application types, 44 known vendor diagnostics, Prettier and 13 + 85 + 26 tests, no skips. The host's optional `node --require ./tools/register.cjs --test tools/mp4-seeks.test.cjs` passed 3/3. Next verify the combined package on the same simulator and finish the reverse-order comparison with build 90. No physical device or account actions.

### Reversed cast comparison and build 100

Used [the short loopback procedure](simulator.md#comparing-background-reclamation) on SDK 2.0.15159, Apple Silicon, AArch64 Release. Profile order was 90, 99, 99, 90. Each was empty before installation. The host read only external process state for these runs. No app-internal memory probe, Appium or account. Numbers below are main-process MiB, median / nearest-rank P95 / sampled maximum. The 12 playback samples per trial include startup. Background values use a single sample about 7.8 s after each Home. With at most eight background observations per cell, P95 equals the maximum.

| Measure | 90 HLS | 99 HLS | 90 4K MP4 | 99 4K MP4 |
| --- | --- | --- | --- | --- |
| Playback PSS, 96 HLS or 48 MP4 reads per build | 177.12 / 195.97 / 200.64 | 170.66 / 185.75 / 187.06 | 233.76 / 244.45 / 248.37 | 223.74 / 242.38 / 245.47 |
| Background PSS, 8 HLS or 4 MP4 reads per build | 152.52 / 168.48 / 168.48 | 140.97 / 149.31 / 149.31 | 168.79 / 173.34 / 173.34 | 152.69 / 160.80 / 160.80 |
| Background USS, same reads | 124.64 / 140.69 / 140.69 | 115.81 / 123.48 / 123.48 | 140.87 / 145.54 / 145.54 | 127.17 / 134.97 / 134.97 |

Background PSS fell at every matched position. HLS reductions ranged from 8.81 to 21.61 MiB and 4K from 10.19 to 20.90 MiB. Relative to the first idle library sample, PSS after the sixth Home was +73.03 and +69.38 MiB on 90, +56.54 and +62.13 on 99. The initial library samples varied from 97.80 to 101.61 MiB. The later 4K samples still grew. The results do not establish an upper bound on repeated playback.

All 24 plays reached 14–15 s and all 216 observations from 3 s onward had three flags. Both policies first reported background with zero flags by 1.91 s for HLS and 0.86 s for MP4. Return to visible took at most 0.16 s on 90 and 0.13 s on 99. The app kept the process, reported empty transport and triggered no matching incident. Visibility and flags cannot measure first decoded frame or audio quality. Local build and FFmpeg work overlapped some trials. Use these results for memory retention only. See [Amazon's FAQ](https://developer.amazon.com/docs/vega/2.0/faq) for the 150 MB background limit. Main-process PSS alone gives only a partial view of the platform budget.

**Local build 100** uses commit `6fc356d10b988db9d3a71f4ca644786c52dcc7e8`, including delayed Home and the separate chat change. Exported the commit with `git archive` to an empty build directory and created `dist/`. Ran the two commands below sequentially. Both passed strict types, ABI, VPT, 14 package checks and SHA-256 validation. Rechecked both digests after copying the artifacts to local `dist/`. The published version and its packages are unchanged.

```sh
docker compose run --build --rm -T -e BUILD_NUMBER=100 -e VEGA_TARGET=aarch64 build sh docker/build.sh
docker compose run --build --rm -T -e BUILD_NUMBER=100 build sh docker/build.sh
```

| Local file | SHA-256 |
| --- | --- |
| `bilibili-vega-1.0.1-100-aarch64.vpkg` | `e3c9b0c635d367e9c8fe6f3297d45bdf4dc64a88b9531ba63bcb2cefd7af2f06` |
| `bilibili-vega-1.0.1-100-armv7.vpkg` | `50f7d37b2f01b565edce90c10fe248a42b1373476cdea6211d720cf209653047` |

### Combined cast results on build 100

Ran the [same six direct Home trials](simulator.md#comparing-background-reclamation) followed by both delayed exits on each of two new guests with the verified AArch64 package. Both guests followed the earlier reversed comparison. Use the [build 90 results](#reversed-cast-comparison-and-build-100) as a reference. The larger savings on private build 99 did not fully reproduce. The table shows MiB, median / nearest-rank P95 / sampled maximum.

| Build 100 | HLS | 4K MP4 |
| --- | --- | --- |
| Playback PSS, 96 or 48 reads | 177.25 / 204.42 / 205.17 | 234.34 / 254.02 / 254.03 |
| Direct Home PSS, 8 or 4 reads | 149.61 / 162.41 / 162.41 | 168.16 / 173.80 / 173.80 |
| Direct Home USS | 121.08 / 133.91 / 133.91 | 139.67 / 145.15 / 145.15 |

First HLS Home PSS was 139.54 and 141.46 MiB. The third gave 152.24 and 154.66. After one 4K input the next HLS exits gave 161.95 and 162.41. The sixth exit ended 72.58 and 67.58 MiB over the initial library reading. The direct 4K Home median differs from the published build by only 0.63 MiB. Neither a repeatable direct 4K improvement nor a foreground memory reduction is established.

All 12 direct casts reached 14–15 s with three flags on all 108 checks from 3 s. Background state with zero flags appeared by 1.91 s, visibility returned by 0.19 s. Afterward each guest played another 4K and HLS pair. The table compares PSS at 10 s after Back in the idle library with the final background sample after sending Home at 11 s.

| Build and guest | 4K library → Home, MiB | HLS library → Home, MiB |
| --- | --- | --- |
| 90, second | 184.00 → 184.13 | 191.08 → 191.20 |
| 99, second | 186.72 → 186.84 | 174.10 → 174.21 |
| 100, first | 206.80 → 180.74 | 185.09 → 178.72 |
| 100, second | 198.71 → 170.12 | 184.54 → 172.55 |

The additional decrease after a delayed Home repeated on both combined-build guests. The starting values varied, so the within-process decrease and the difference between builds answer different questions. All 16 build 100 plays advanced, cleared transport, dropped media flags, kept the process and returned with no matching incident. The remaining question is how much more can be reclaimed after asynchronous adapter cleanup. Test that separately before changing the policy again.

### Adapter timing experiment

Based on `6fc356d`, private AArch64 diagnostic 101 (`75b3c4bcc8744dd61ba6f103bee48cc1d84b272f63aebee9f14290c19dca39ba`) took an aggregate `Pss` reading inside the main process just before and after the build 100 hook. It repeated the reading and intervention as soon as the existing `MediaLifetime` release promise settled. The probe used `/proc/self/smaps_rollup` with a fallback to summing `Pss` from `/proc/self/smaps`. It kept numeric values only and emitted them on the next activation. Same private build command and six-cast sequence. VPT, ABI, strict types and SHA-256 passed.

| Input in sequence | First decrease, MiB | Additional decrease after release, MiB | Time from first request to release callback, ms |
| --- | ---: | ---: | ---: |
| HLS | 6.39 | 0.00 | 7.05 |
| HLS | 2.54 | 0.00 | 3.85 |
| HLS | 5.64 | 0.00 | 5.20 |
| 4K | 7.93 | 4.88 | 3.79 |
| HLS | 8.07 | 0.00 | 6.12 |
| 4K | 16.30 | 12.06 | 6.80 |

All six clocks reached 14–15 s with the same process after Home, no residual media flags or transport and no matching incident. Both local MP4 trials benefited from waiting for cleanup. The redundant pass after HLS cost time with no measured gain. The intervals include the first collection, trim and sampling. These observations motivated a private single-pass trial that waits for the existing release promise. Keep immediate native teardown independent of that promise.

### Build 90 guest playback reference for the optimization pass

Fresh AArch64 profile on the same host. Enabled the automation toolkit only in this guest. Timed three Right, Down, Left, Up circuits on the default Popular grid. All 12 moves landed on the expected card. Median / P95 / maximum from host key dispatch to observed focus was 368.5 / 395 / 395 ms including VDA and Appium polling. The timing includes host overhead. TV frame times remain unmeasured.

Opened the same public first episode via Search. During 45 s of DASH playback with the main panel open the clock advanced 13 → 58 s. All 46 one-second samples had three media flags. PSS was 150.91 / 154.22 / 154.39 MiB. Both scheduled pairs in the panel changed. A later full-screen pair showed little change and another was still. Sent Home, waited 12 s, confirmed the resume prompt held zero flags for two seconds and pressed OK. At 10 s in the background PSS was 148.74 MiB. The three flags returned 2.30 s after OK and the clock reached 75 s. Back restored the initial card.

Moved to Live, searched for CS2 and opened the first result. The driver initially misread the full-screen quality label as an open panel and sent an extra Back. Updated the private driver to check focus bounds. Reopened the same card. Automatic quality delivered 250 on HLS line 1 of 2 at both checks. Ran 45 s each with overlays off, danmaku on, then chat only. All 135 one-second samples showed three flags and the three picture pairs changed. The clock advanced 46 → 210 s including menu interaction. Observed drops stayed at zero. One chat check indicated a connection and visible messages. No message content was retained.

PSS medians from nine five-second samples per phase were 187.25, 187.10 and 189.37 MiB. Across 27 samples PSS was 187.49 / 189.91 / 190.23 MiB and USS 163.11 / 165.54 / 165.85 MiB. Sent Home for one minute. Flags cleared by 0.41 s. PSS was 174.98 MiB at 58 s. The same process automatically resumed with three flags at 3.14 s, motion and a running clock. Back restored the search result. No matching incident. Closed the automation session and the isolated simulator. No audio capture or device test in this comparison.

### Guest playlist availability

On the same host, loaded the project modules with `tools/register.cjs` and synthetic storage. Used guest GETs only with the app's normal headers, no credentials. Queried `listVideos` for the first six CS2 live search results and `playback` for each. For the returned HLS manifests, read only the playlist text with a 20 s deadline and checked the HLS header and segment count. Discarded the contents and addresses. These host checks did not request media fragments.

All six selected fMP4 at tier 250 with two lines. All six first-line playlists arrived in 323–673 ms with 6–10 segments. For the first result a TS fallback failed to return its playlist within 20 s. Repeating the first-result comparison gave a valid fMP4 playlist in 417 ms and timeouts at 20 s on two distinct TS hosts. Both requests used the selection logic in `upstream/liveStream.ts`. The present first page had no TS-only room. It cannot establish availability for the earlier room or another network. Keep fMP4 first and retain the existing timeout and failover policy. The [single-tier 120 fps limitation](#high-frame-rate-case-and-a-ts-only-room) remains open. No new 120 fps claim follows from these playlist checks.

### One collection after adapter release

Private build 102 used the build 100 source with the pending changes to `Root.tsx` and `src/media/lifetime.ts`. Verified both files and `liveChat.ts` byte for byte against the working tree. Same SDK and [cast procedure](simulator.md#comparing-background-reclamation), no probe. Strict type, ABI, VPT, 14 package checks and SHA-256 passed. AArch64 digest `c315d017042662295449ec950fe0ede03e156401f07b3e84f06fe0ea99c86c63`.

Ran three fresh profiles. The first and third completed the entire sequence. Direct Home results below use those two profiles with median / P95 / sampled maximum in MiB. Compare [build 100](#combined-cast-results-on-build-100) and [the release](#reversed-cast-comparison-and-build-100). This is a sequential comparison on one host. No random allocation of builds to trials.

| Build 102 | HLS | 4K MP4 |
| --- | --- | --- |
| Playback PSS, 96 or 48 reads | 174.38 / 191.93 / 193.67 | 226.82 / 240.88 / 245.49 |
| Direct Home PSS, 8 or 4 reads | 144.86 / 153.79 / 153.79 | 156.90 / 161.69 / 161.69 |
| Direct Home USS | 117.51 / 125.21 / 125.21 | 128.91 / 135.49 / 135.49 |

Compared by visit position in chronological profile order, all 12 final PSS readings were lower than 100 and 90. The 4K reductions against 100 were 6.48–13.48 MiB. First HLS Home gave 137.84 and 140.03 MiB. After 4K the next HLS exits gave 150.43 and 153.79 MiB. Sixth exits were 63.06 and 58.64 MiB over the initial library. All 108 scheduled samples from 3 s on had three flags. The app cleared media by 1.91 s and was visible again by 0.14 s. In the two delayed-Home pairs, 4K went from 188.60 to 179.80 and 181.44 to 164.31 MiB. HLS went from 195.04 to 185.89 and 176.69 to 165.00 MiB. Delayed exit remains variable and above budget.

**Startup miss.** In the second profile the third HLS trial reported PLAYING with zero position and duration at 3 and 15.25 s. All 12 flag samples showed one flag. Home at 16 s ended the observation before the 35 s startup deadline. Count this as a failed start. The following 4K, HLS and 4K all passed. A six-play repeat in the same process and the third fresh profile both passed without needing the added 40 s observation window. No matching incident, media error marker or failed cleanup in these profiles. Cause unresolved. The evidence cannot rule out a regression. Recheck HLS starts after Home on the final package.

Across all three fresh profiles, 17/18 direct starts passed. Excluding only the failed start gives background PSS medians of 144.92 MiB for 11 HLS and 154.51 for six MP4 plays. The six extra same-process trials and four delayed exits also passed. The decision is to keep one optional collection after the existing cleanup promise. Synchronous media teardown and the immediate allocator hint still run first. A late completion must belong to the current hidden visit. The new assertion failed on the earlier policy and the 14 focused tests passed after the change.

Host `npm test`, `npm run test:client`, `npm run test:soak`, strict types and Prettier passed. `sh docker/check.sh` also passed 13 + 86 + 26 tests with no skips and the same 44 vendor diagnostics. Next build both targets from the committed snapshot and repeat the guest controls.

### Local build 103

Source `c08dc1694403a714971fb7617080c93d22c15960` on `perf/background-memory`. Exported the commit with `git archive` to an empty directory and created `dist/`. Application and native sources match the [build 102 experiment](#one-collection-after-adapter-release). This checkpoint uses the normal build script with an explicit local build number. It includes no diagnostic hooks. The published tag, default build number and GitHub release are unchanged.

```sh
docker compose run --build --rm -T -e BUILD_NUMBER=103 -e VEGA_TARGET=aarch64 build sh docker/build.sh
docker compose run --build --rm -T -e BUILD_NUMBER=103 build sh docker/build.sh
node --require ./tools/register.cjs --test tools/mp4-seeks.test.cjs
node --expose-gc --require ./tools/register.cjs --test tools/regression.test.cjs
```

Both release builds passed strict application types, ABI, VPT and 14 package-entry checks. Verified the SHA-256 files in the isolated build directory and again in local `dist/`. Rechecked both build 90 files. The host FFmpeg seek tests passed 3/3 and the host regression suite with the optional collector exposed passed 66/66 without skips. The latter overlaps the 125 tests in the container check. No hardware installation or remote CI run for this local branch.

| Local file | SHA-256 |
| --- | --- |
| `bilibili-vega-1.0.1-103-aarch64.vpkg` | `6af035500bc69886c9409707d35a11a4e72ebb16e80ac7d90c5793cd6906a0bb` |
| `bilibili-vega-1.0.1-103-armv7.vpkg` | `b424e1525a47e987f07ad41c3133c0100d01c9a694fb977c0c1db3291276df56` |

### Build 103 cast comparison

Two new empty AArch64 profiles on the same Apple Silicon host with SDK 2.0.15159. Followed the [six-play loopback sequence](simulator.md#comparing-background-reclamation) on each, then the two delayed exits. Both build 90 controls above predate these runs. Matched each visit by profile order and position. The [reversed experiment](#reversed-cast-comparison-and-build-100) used build 99. These final measurements are sequential. The ARMv7 build overlapped the first two HLS visits in the first profile.

Values are median / nearest-rank P95 / maximum of main-process readings in MiB. Playback includes startup. Each direct Home contributes one reading at about 7.8 seconds. P95 equals the maximum for the small background samples.

| Metric per build | 90 HLS | 103 HLS | 90 4K MP4 | 103 4K MP4 |
| --- | --- | --- | --- | --- |
| Playback PSS, 96 HLS or 48 MP4 samples | 177.12 / 195.97 / 200.64 | 175.88 / 193.43 / 195.25 | 233.76 / 244.45 / 248.37 | 229.70 / 246.46 / 247.58 |
| Home PSS, 8 HLS or 4 MP4 samples | 152.52 / 168.48 / 168.48 | 144.72 / 156.58 / 156.58 | 168.79 / 173.34 / 173.34 | 158.17 / 163.82 / 163.82 |
| Home USS, same visits | 124.64 / 140.69 / 140.69 | 116.81 / 128.96 / 128.96 | 140.87 / 145.54 / 145.54 | 130.20 / 136.20 / 136.20 |

All 12 matched background PSS values fell. The difference in medians was 7.80 MiB for HLS and 10.62 MiB for 4K. Individual reductions ranged from 3.89 to 14.45 and 7.17 to 13.88 MiB. Only 5 of 12 PSS readings immediately before Home were lower. The 4K playback P95 rose by 2.01 MiB. No consistent foreground saving.

The two HLS visits immediately after 4K ended at 156.01 and 156.58 MiB in the background. The sixth Home was 58.17 and 63.75 MiB above the initial library, compared with 73.03 and 69.38 MiB on build 90. Retained memory still depends on prior plays. These observations cannot establish compliance with the [platform budget](https://developer.amazon.com/docs/vega/2.0/faq).

All 12 direct trials on build 103 advanced from 2–3 to 14–15 seconds. No extended observation was needed. All 108 reads from 3 seconds onward had three media flags. Home cleared them by 1.91 seconds for HLS and 0.86 seconds for MP4. Every return preserved the process, with zero flags and an empty transport. Visibility returned within 0.20 seconds. That measures the app window. The [build 102 startup miss](#one-collection-after-adapter-release) did not recur in these 12 visits. Its cause remains unknown.

After the six direct visits in each profile, played 4K and then HLS with Back followed by Home 11 seconds later. From the 10-second library reading to 7.8 seconds in the background, 4K PSS went from 179.50 to 164.92 and from 192.30 to 178.01 MiB. HLS went from 183.17 to 173.77 and from 189.72 to 180.97 MiB. All four advanced to 14–15 seconds and preserved the same process with empty transport on return. No matching incident or media cleanup error across either profile. A later Home can still free memory after the foreground allocator hint, but these four final observations exceed budget.

Compressed AArch64 size changed from 2,038,923 to 2,039,368 bytes and ARMv7 from 1,998,854 to 1,999,642 bytes. Next compare guest focus, episode playback and live return with the [build 90 reference](#build-90-guest-playback-reference-for-the-optimization-pass) using the same AArch64 package.

### Build 103 guest playback and focus

Used the same host, fresh Chinese guest, AArch64 release package and remote sequences as the [build 90 guest run](#build-90-guest-playback-reference-for-the-optimization-pass). On two attempts the first accessibility read contained no focused card. No keys had been sent. A diagnostic read returned 81 elements with no focus and later 332 with the first card focused. Allowed the host driver up to three seconds to read the initial focus. Kept the post-key polling and timer unchanged. No app change.

All 12 directions in three Right, Down, Left, Up circuits on Popular reached the expected card and returned to the start. Host dispatch to observed focus was 371 / 411 / 411 ms median / P95 / maximum against 368.5 / 395 / 395 ms on 90. This includes VDA, Appium and polling. The sample cannot establish a difference in TV input latency.

The same public DASH episode advanced from 12 to 57 seconds in 45 seconds. All 46 one-second reads had three flags. Both scheduled picture pairs changed. PSS was 151.24 / 154.10 / 154.49 MiB and USS 125.39 / 128.23 / 128.62 MiB. On Home, flags cleared by 0.41 seconds. At 10 seconds PSS was 143.67 MiB against 148.74 MiB on 90. One visit per version. After 12 seconds away the same process showed Continue Watching with no media flags for over two seconds. The three flags returned 2.32 seconds after OK, compared with 2.30 seconds on 90. The clock reached 74 and then 87 seconds. Some full-screen pairs showed little or no change, including one still pair after a large change. The samples establish progress without ruling out short stalls. Back restored the original card and zero flags.

The first CS2 live result matched both visible card labels from build 90 on entry and again after Back. Automatic quality showed tier 250 and HLS line 1 of 2 at both endpoints. The program and traffic changed between runs. The two live sessions provide functional checks under similar conditions. Use the [loopback trials](#build-103-cast-comparison) for controlled input.

| Same guest actions | 90 | 103 |
| --- | ---: | ---: |
| Three media flags in 45 seconds each with overlays off, danmaku only and chat only | 135/135 | 135/135 |
| Pairs with picture changes | 3/3 | 3/3 |
| Observed drops at the first and last check | 0 → 0 | 0 → 0 |
| Clock in seconds including menus | 46 → 210 | 20 → 183 |
| PSS medians by phase, MiB | 187.25, 187.10, 189.37 | 189.22, 189.48, 186.39 |
| PSS median / P95 / max, 27 five-second readings in MiB | 187.49 / 189.91 / 190.23 | 186.44 / 190.54 / 190.91 |
| USS on the same schedule, MiB | 163.11 / 165.54 / 165.85 | 160.38 / 164.49 / 164.86 |
| First background sample with no flags, seconds | 0.41 | 1.90 |
| PSS after 58 seconds in the background, MiB | 174.98 | 168.23 |
| Automatic live return to three flags, seconds | 3.14 | 2.64 |

Both chat checks showed a connection and messages. On 103 the same process resumed after a minute with motion and a running clock. Back restored the card with no media flags. No matching incident or media error marker in the guest. No audio capture, frame-rate measurement or physical-device test. The small live sample and nonidentical content cannot establish a 6.75 MiB improvement in general. Both background readings exceed budget.

### Build 103 long CS2 session

A new private AArch64 guest matched both card labels from the short run. Used Auto with tier 250 and HLS line 1 of 2 at the start. One uninterrupted app visit included three 600-second observation windows. The menus between windows are outside the counts. Used the host [observer and sampler](simulator.md#read-only-sampling) with source `c08dc16`, role `main`, `phase: play`, `count: 120` and a separate `comments` label for each window. Independently read flags once per second and compared two cropped images two seconds apart each minute. The driver waited briefly for a focused control before reading the menu. No telemetry in the package.

| Ten-minute window | Full / partial / zero media flags | PSS median / P95 / max in MiB | USS median / P95 / max in MiB |
| --- | --- | --- | --- |
| Off | 599 / 1 / 0 | 186.20 / 189.92 / 191.39 | 160.01 / 163.73 / 165.20 |
| Danmaku only | 595 / 5 / 0 | 197.94 / 210.19 / 210.56 | 171.75 / 184.01 / 184.36 |
| Chat only | 582 / 16 / 2 | 211.21 / 212.19 / 215.35 | 185.02 / 186.04 / 189.15 |
| Combined | 1,776 / 22 / 2 | 197.58 / 211.99 / 215.35 | 171.41 / 185.80 / 189.15 |

All 360 five-second memory readings arrived. Maximum interval within a phase was 5.002 seconds. Swap PSS and DRM were zero for the observed main container. RSS was unavailable. The guest full memory pressure counter did not rise. First and last minute PSS medians were 184.17 and 198.59 MiB. The three phases run in a fixed order on changing public content, so their differences include time and stream conditions. The [build 90 long sessions](#build-90-cs2-category-and-home) used other broadcasts.

All 30 scheduled picture pairs changed and all ten chat checks showed a connection with messages. The samples missed a disruption between picture checks. During the chat phase one to two media flags were present at seconds 375–377 and 383–389. All flags disappeared at 390–391. Three were back at 392, with further partial readings at 394–396 and 411–413. The final quality check showed 250 on line 2 of 2. The player clock showed 218 seconds after about 30 minutes, consistent with a stream restart. The observed drop counter changed from zero to three. No crash, terminal error or user intervention was needed. The measurements do not determine the exact time without video or audio.

**Slow automatic return.** Home cleared all flags by 0.41 seconds. At 58 seconds the main process used 173.58 MiB PSS and 147.42 MiB USS. On relaunch after a minute the same process was visible in 0.13 seconds. There was one media flag by 2.29 seconds and still one at 19.68 seconds. After a brief zero reading all three appeared at 20.68 seconds. Motion returned. The first panel read supplied no clock. A separate quality check showed tier 250 on line 2 and a 34-second clock. During the next 96-second window all 96 reads had three flags, both picture pairs changed, and PSS was 205.47 / 209.03 / 209.05 MiB. The surrounding menu reads showed 34 → 147 seconds including interaction.

Repeated Home for 60 seconds twice without changing the app or selecting a line manually. PSS at 58 seconds was 179.02 and 178.65 MiB. Both cleared media by 0.41 seconds. Both resumed automatically on line 1 at tier 250 with three flags after 2.38 and 2.69 seconds, moving pictures and all ten subsequent one-second observations full per visit. Back restored the matching card. All visits preserved the process.

The filtered observer recorded no media error or native release warning. A retrospective query returned no matching history, so it cannot establish the cause of the delay. A separate guest check matched both search labels and fetched fresh fMP4 playlists on two distinct lines in 102 and 97 ms with six segments each. This later host test did not request segments and cannot show what happened on the original attempt. Repeated 16 offline recovery and HLS tests from the client, regression and soak suites. All passed. Retain the current retry policy. A long automatic return and the earlier in-stream interruption remain possible.

After the final Back, stayed on the live result until the library was idle. A further Home reduced PSS from 190.81 to 177.22 MiB at 58 seconds. The same process returned to the matching card without playback after one minute. Visibility took 0.19 seconds. No matching ACR report. Closed Appium, the private emulator and the local media server. The SDK reported the simulator stopped and disconnected.

### Build 103 handoff

- Resume on `perf/background-memory` from the current tip. The last runtime change is `c08dc16`. Rechecked `sh docker/check.sh` after the guest session. Strict application types, the formatter and 13 + 86 + 26 tests passed without skips. The vendor allowance stayed at 44. The build 90, 100 and 103 SHA-256 sidecars matched both local packages of each build. Only documentation changed after the build 103 source. No release or remote branch change in this pass.
- Keep the TypeScript chat and hidden-player changes with the existing C++ allocator hint. The cast comparison supports lower background retention. The public stream still exceeded budget and does not isolate any one allocator. No new C++ data path or Rust trial is justified by these results.
- First follow up on slow live return. Reproduce the interruption on the same room or the [two-origin fixture](simulator.md#two-live-origins). Separate time to fresh source, playlist, first fragment, media flags and moving picture. Compare line changes on 90 and 103 under the same delay before adjusting any retry deadline. Keep the 20.68-second result in the comparison.
- Next measure retained memory after repeated 4K and live sessions. Collect process and graphics counters separately where available. Use the same clips and both build orders. Device installation is deferred. The simulator cannot verify TV memory, frame rate or audio sync. Recheck the earlier [120 fps and TS cases](#high-frame-rate-case-and-a-ts-only-room) when suitable rooms are available.

## Live return and long-play memory · 2026-12-30

Started at `f13e2a9` on `perf/background-memory`. Fetched origin and the read-only upstream separately. Their main branches remained at `4ffa2de` and `425a121`. Verified the four local build 90 and 103 packages against their SHA-256 sidecars. Use isolated AArch64 simulator profiles with SDK 2.0.15159. Physical testing remains deferred.

1. Reproduce the [20.68-second automatic return](#build-103-long-cs2-session) under controlled conditions. A specific hypothesis is that starting a fresh player after a recent failover discards the working line and pays the same primary outage cost again. Time the first manifest and fragment on both lines, media flags, motion and Home on unmodified player logic before making a change.
2. Measure the memory retained by the same stream at matched times after Home. Separate memory in use, free allocator pages and media ownership where available. Retain changes only with repeated gains and working playback and resume.
3. Check the final packages and a longer guest session. Evaluate the existing C++ path, Go and Rust based on measured ownership, platform support and implementation cost. Keep account data, live URLs, the virtual-device contents and temporary diagnostics out of Git.

### How a warm return repeated a live outage

Private builds 104 and 105 use `c157714` and `c08dc16`, the release inputs for 90 and 103. Both used the [two-origin response](simulator.md#two-live-origins) with six synthetic rooms placed on Popular so every visit began on the same first card. Replaced only this listing, the room status check and the play-info data. The selector, player and cleanup policies were unchanged. Kept the default Auto preference, no overlay and a 56-second 1080p60 fMP4 test clip with two-second segments on both tiers. The mock can reproduce the request order and timing. It cannot reproduce the bitrate or a particular public network.

Each package was built from a separate `git archive` with `docker compose run --build --rm -T -e BUILD_NUMBER=N -e VEGA_TARGET=aarch64 build sh docker/build.sh`. Strict application types, ABI, VPT and 14 package checks passed. Verified SHA-256 before installation into separate empty guests.

| Local diagnostic | Source | SHA-256 |
| --- | --- | --- |
| 104 | 90 player | `9717f1869b14980dde3bff324c01bc2bb19dc4297bbafa13d9a119d91fb3022b` |
| 105 | 103 player | `1c89947934d4a0082f948814cf94b7a5eabdd08c272b7f9310fd302739a410c7` |

After one healthy warm-up, played each profile, sent Home seven seconds after the first full read, waited nine seconds and relaunched. Inspected the window, transport flags, two image crops and the fixture request sequence. The timer for each return starts at launch dispatch and ends at the first of two consecutive reads with all three flags, sampled every 250 ms. This is a readiness proxy. Screen motion was checked separately. Returned to the same card with Back before the next trial.

| Ordered profile | Build 104 return in seconds | Build 105 return in seconds |
| --- | ---: | ---: |
| Normal | 0.510 | 0.504 |
| Slow primary playlist | 7.002 | 7.502 |
| Primary 503 | 2.506 | 1.754 |
| Slow primary segments | 9.506 | 10.009 |
| Slow primary playlist again | 7.503 | 7.254 |
| Both high-tier playlists slow | 18.009 | 17.503 |
| Normal | 0.507 | 0.510 |

Both versions held the process and showed motion on all returns. Visibility took at most 0.31 seconds. All background observations at 7.8 seconds had zero flags. For the two slow high-tier origins on 105, the first new playlist request reached line 1 at 65 ms, then line 2 at 7.23 seconds. The lower-tier playlist arrived at the server at 16.99 seconds and the first media segment request at 16.99 seconds. The original start had already visited both lines and downgraded. Launching a fresh player on return recreated the same failure path. These trials establish a mechanism for the delay. The public session's network history is incomplete.

Two new app-level tests first failed on 103, which picked the first host and requested 10000 after successful failover or downgrade. `df27724` reuses a short-lived preference for the previously working route. A nested mock in the older updateend test left a VOD stub in place for later tests. Reproduced with just those two tests and removed the nested mock. Nine new warm-return cases passed together and the full host run passed 13 + 95 + 26 tests with strict application checks and formatting.

### Live return when the working line changes

Built AArch64 diagnostic 107 from `df27724` using the same inputs and procedure as 105. SHA-256 `23cc064a98b5939a127ab876510e1e1fd1e0ab2a40d5a6961d6194a54f1546be`. Strict application types, ABI, VPT and all 14 package checks passed. The seven [ordered profiles](#how-a-warm-return-repeated-a-live-outage) returned in 0.500, 0.500, 0.505, 0.500, 0.503, 0.502 and 0.503 seconds. The new selection reached line 2 directly after each primary fault. When both high-tier playlists were slow, it reached the low tier on line 1 directly. The two healthy returns used line 1 at the high tier.

A warm hint can also outlive the outage. Changed the [loopback profile](simulator.md#two-live-origins) immediately before launch for these three additional visits. On 105, the two reversals of line health took 0.500 and 0.503 s. On 107 a slow secondary playlist took 7.759 s and slow secondary segments took 9.760 s. The first request reached the second line, followed eventually by the healthy first line. Restoring both tiers on return took 0.504 s on 105 and 0.508 s on 107. The latter resumed at 250. The seven-second samples do not cover the later upgrade. All ten returns on 107 showed motion and retained the same process. After return eight, the first Back assertion for focus and cleared flags at about 1.4 s failed. A separate read confirmed the first card with no flags. Continued the last two trials in that same process with bounded rechecks. No matching incident.

Two focused assertions initially failed on 107. The app did not distinguish a remembered backup and the networking layer still allowed two attempts. `72c54b8` limits connection attempts during loading only for the remembered backup with an untried alternative. Includes coverage for a host promoted to primary, retries, post-load requests and the ordinary deadlines. All 13 + 97 + 26 host tests passed with strict types and formatting. Added the two reversal profiles to the simulator harness after reproducing the missing-profile error.

### Where memory remains after live playback

Followed the [rolling live protocol](simulator.md#repeating-a-live-memory-test) in an isolated Apple Silicon Vega 2.0.15159 guest. Diagnostic AArch64 106 was built from `c08dc16` with the same offline responses as 105. SHA-256 `42fe5abed1947f6a7a62ac1588e7756870ce74ba5504424e7006b85bfc50578d`. The private copy sampled the process's own `smaps` and [allocator counters](https://man7.org/linux/man-pages/man3/mallinfo.3.html) via a generated C++ binding. Kept only numeric totals. The probe adds work and log sampling missed some internal events. Used external process PSS for comparisons. Main swap PSS and DRM were zero. Application-wide memory on a TV remains unverified.

| Build 106 interval | Playback PSS median / P95 / max (MiB) | PSS after Home (MiB) | Allocator used / free after cleanup (MiB) |
| --- | --- | ---: | --- |
| First 180 seconds | 158.38 / 159.54 / 159.92 | 129.20 | 25.4 / 26.9 |
| Next 180 seconds | 159.73 / 162.90 / 162.94 | 133.64 | 25.7 / 43.0 |
| HLS cast | 170.41 / 174.35 / 174.35 | 141.43 | 26.9 / 65.3 |
| 4K MP4 cast | 218.09 / 229.94 / 229.94 | 144.56 | 27.8 / 89.0 |
| HLS cast | 176.37 / 179.28 / 179.28 | 144.64 | 28.6 / 101.1 |
| 4K MP4 cast | 218.98 / 228.25 / 228.25 | 146.93 | 29.3 / 136.7 |

The room had all three flags on 360/360 reads and six changing picture pairs per interval. The same process resumed in 0.502 and 0.500 s. Back restored the card. PSS after 5.8 more seconds in the library was 154.57 MiB. All four casts reached 14–15 s and passed all 36 flag checks from 3 s. Each return had empty transport. The last readings were at ten seconds for the room and 7.8 seconds for casts. No matching incident. Playback PSS includes startup for casts.

The second room exit had 161.9 MiB before release, 154.5 after native detach, 144.4 after the first [allocator trim](https://man7.org/linux/man-pages/man3/malloc_trim.3.html) and 133.6 about 1.2 seconds after the remaining cleanup. This shows a contribution from the existing C++ call. Allocator free space grew by about 110 MiB from the first return to the last. PSS grew by about 18 MiB. Free space includes pages already returned to the operating system. It cannot be added to PSS or treated as potential savings. Neither the loaded Hermes library size nor a group of anonymous mappings measures the JS heap.

All diagnostic packages in this section used the [same build command](#how-a-warm-return-repeated-a-live-outage), strict application checks, ABI, VPT, 14 package entries and verified SHA-256 sidecars. The Vega scanner flagged missing compatibility entries for the pinned Async Storage and W3C Media versions in these builds. This pre-existing SDK diagnostic did not prevent module registration, package validation or playback. Kept the vendor files unchanged.

### Does a second collection help after Home?

Built private AArch64 109 from the 106 inputs. SHA-256 `12a2ecb5aa8e1ef98061f7b7d2c0e0d4c1663c96efebd3286faab2abf94de736`. Added an aggregate stage report and a second optional collection and trim after 400 ms, guarded by the same hidden visit. Excluded the first profile. During minute two, before any Home, the observer detected audio sink errors. After a change of line the same guest reached Retry with 20 consecutive zero-flag checks. Manual retry showed motion but only one flag at the final timed check. A later check had three. Home cleared the flags and the app relaunched with three flags and motion. Back reached the card with one flag still present at 1.6 s. The observer counted 50 audio sink callbacks and five media error markers over that profile. No matching crash report. A Docker build overlapped the original interruption. The cause is unresolved.

Reran the identical package on a fresh guest without concurrent builds. All 360 room observations, 12 picture pairs, four casts and 36 late cast observations passed. No corresponding error or incident. Both automatic returns worked at 0.508 and 1.503 seconds. The six final background readings were 131.47, 138.07, 150.67, 152.01, 151.98 and 154.48 MiB. All exceeded their respective 106 observations.

Measured main-process PSS immediately before and after each collection plus trim in this second profile. The existing post-unmount operation returned 5.65–18.98 MiB, median 8.99. The extra operation returned 0.12–0.37 MiB, median 0.29. This is much smaller than the variation between profiles. Rejected the extra timer and second collection. The original release path remains in place.

### Return with a stale backup

Diagnostic 108 used `72c54b8` and the same Apple Silicon AArch64 build and fixture as 107. SHA-256 `ebf4e55193cd31066cc1d4d447c1c2f85f19e1b9d9005e5ff01aebebd7192ead`. Ran all ten visits in order. Readiness in seconds uses the first of two consecutive full media samples at 250 ms intervals. Full results include the cost of taking a bad hint.

| Conditions before Home and on return | 105 (103 policy) | 107 (remember route) | 108 (limit backup wait) |
| --- | ---: | ---: | ---: |
| Healthy | 0.504 | 0.500 | 0.510 |
| Slow primary playlist | 7.502 | 0.500 | 0.255 |
| Primary 503 | 1.754 | 0.505 | 0.503 |
| Slow primary segments | 10.009 | 0.500 | 0.510 |
| Slow primary playlist again | 7.254 | 0.503 | 0.507 |
| Both high-tier playlists slow | 17.503 | 0.502 | 0.507 |
| Healthy | 0.510 | 0.503 | 0.504 |
| Slow primary playlist → slow backup playlist | 0.500 | 7.759 | 3.505 |
| Slow primary segments → slow backup segments | 0.503 | 9.760 | 3.505 |
| Both high tiers slow → healthy | 0.504 | 0.508 | 0.501 |

On 108 all ten returns kept the process, restored the three media flags and had changing picture samples. Visibility took at most 0.257 s, and background with no flags was observed by 1.91 s. Each Back restored the starting card with no flags on the first read. In the reversed cases the first working playlist request reached the primary at 3.077 and 3.130 s. This tradeoff affects only recent failover where the backup has now degraded. Cold starts still traverse the original failure path. The initial open with both high tiers slow took 18.258 s. The 0.255 s sample is near the polling resolution.

Repeated the tier-to-healthy test on 108 with a longer watch. Initial open took 18.004 s. After nine seconds on Home, readiness took 0.503 s at 250. The local server received a new high-tier playlist request at 46.311 s and a 10000 segment request at 46.315 s. Of 205 quarter-second polls after the initial seven-second hold, 200 were full, four partial and one empty. The final picture pair changed and Back restored the card. The source change briefly interrupted the media flags. Both synthetic tiers have the same bytes. This checks the selection and recovery path only. No matching incident in the guest.

### Quiet library measurements

Ran the [Back and delayed Home schedule](simulator.md#quiet-library-after-back) under SDK 2.0.15159 on separate Apple Silicon simulator profiles. Each sequence has a 180-second rolling room and four casts in the same process. Each cast lasts 16 seconds. Measured main PSS before the old five-second trim, at ten seconds after Back and at 7.8 seconds after the later Home. Kept the [same local media and package checks](#how-a-warm-return-repeated-a-live-outage). No accounts, device installs or remote writes.

| Private AArch64 build | Source and local additions | SHA-256 |
| --- | --- | --- |
| 110 | 106 input with one process-wide allocator setting | `90e5cc11b5126c74410931eb118d2b19eaaee9546dbc3309ed53bd8706b66e6b` |
| 111 | 106 input with a timed library collection before the trim | `9ac291f13ae3232b8e968a672fc04a352711e51dc405d8dfaf9c3597de9597e2` |
| 112 | `4802d4b` with the same room data as 105, no memory instrumentation | `ce7a8f5b7f9a5ae5223be65676522a022575717a764450e48aae756cfe78a942` |
| 114 | 106 input with read-only thread counts, default allocator | `b3714bb619bc59bb959a14402c692b56040c3b2dc5b86e259ba87f850f6f0a1c` |

On 111, the diagnostic waited for the retired media adapter after five seconds in the library. It measured the optional runtime collection and the existing C++ free-page hint together. These took 3.78, 6.12, 5.74, 7.79 and 9.91 ms, median 6.12 ms. PSS dropped by 24.21, 21.75, 78.34, 30.29 and 53.66 MiB during those operations. These combined drops include the old trim. This pilot still allowed a later Home collection. The second 4K exit left 183.37 MiB in the background. Passing all 216 flag checks did not imply that the process met the memory budget.

Three new lifecycle regressions covered delayed adapter release, input and invalidation. After reproducing the missing behavior, `4802d4b` moved the one optional collection to the first quiet library or hidden visit after playback. The native Home hint remains synchronous. Ran `npm run typecheck`, `npm run format:check`, `npm test`, `npm run test:client` and `npm run test:soak`. Application types, formatting and 13 + 100 + 26 tests passed with 44 known vendor diagnostics.

On 112, played the room again for 24 seconds and pressed Back. Right and Left moved the focus from x = 50 to 662 and back to 50. The first changed bounds were observed in 348 and 350 ms including automation. Main PSS held near 176.55 MiB through 13.6 seconds after Back and reached 145.77 MiB at 14.2 seconds, about five seconds after the last input. The media flags stayed empty. This agrees with the timer guard tested offline.

Repeated the slow playlist, reversed segment outage and two slow high-tier cases on 112. Automatic return took 0.500, 3.501 and 0.504 seconds with changing pictures in all three. The reversed case requested the healthy line at 3.130 seconds. All three Home visits cleared media. No matching crash report.

### Process-wide allocation policy

The last two exits on 111 left 158.98 and 183.37 MiB of PSS in the background. Internal samples showed allocator bytes in use of 28.7 and 28.8 MiB. The PSS of anonymous ranges at least 8 MiB in size rose from 42.3 to 66.8 MiB. The mapping size alone cannot identify ownership. This motivated testing when the C library returns larger allocations.

Only in a disposable copy, 110 requested a 256 KiB `M_MMAP_THRESHOLD` during native module registration. The call was experimental and its return value was not recorded. On 114, [the C library's single-thread indicator](https://sourceware.org/glibc/manual/2.41/html_node/Single_002dThreaded.html) was zero both at static initialization and registration. The process reported 31 threads at registration. The [GNU allocator documentation](https://sourceware.org/glibc/manual/2.41/html_node/Malloc-Tunable-Parameters.html) flags initialization and multi-thread safety concerns. A fixed threshold also disables automatic tuning for the whole process. Excluded this change and all probes from the product. Reconsider only if a supported setting before process startup becomes available.

The two private profiles both passed 180 room polls, six motion pairs and 36 cast flag checks from three seconds onward. All four cast clocks advanced and the transport was empty on return. The current thread probe on 114 is read-only. Neither build used the new quiet-library policy.

| Playback order | Median playback PSS on 114 / 110 (MiB) | Background PSS on 114 / 110 (MiB) |
| --- | --- | --- |
| Rolling HLS | 156.72 / 146.87 | 129.11 / 127.24 |
| HLS cast 1 | 158.21 / 153.11 | 130.13 / 129.63 |
| 4K cast 1 | 211.53 / 198.88 | 139.20 / 131.38 |
| HLS cast 2 | 173.97 / 164.66 | 152.15 / 132.18 |
| 4K cast 2 | 230.05 / 199.26 | 164.45 / 132.93 |

One sequence per setting. The last allocator samples showed 28.9 and 29.3 MiB in use, respectively. Main PSS differed by 31.52 MiB. These results make allocation patterns worth investigating. They cannot establish the effect of a language rewrite, safe concurrent initialization or repeatable savings on the TV. See the [language decision](../Architecture.md#language-choice-for-memory-work).

### Reversing the quiet library comparison

Used 112 then 105, followed by 105 then 112 in four empty AArch64 guests. Both have the same offline room data. Neither build contains allocator instrumentation. The player in 105 is the control from build 103. There were no concurrent builds. Each cell shows main PSS in MiB at 4.5 s and 10 s after Back, then at 7.8 s after Home. Followed the [same quiet exit protocol](simulator.md#quiet-library-after-back).

| Media | 105 first pair | 112 first pair | 105 second pair | 112 second pair |
| --- | --- | --- | --- | --- |
| Rolling room | 154.67 / 139.89 / 131.87 | 158.59 / 135.32 / 135.42 | 159.30 / 141.59 / 133.30 | 159.41 / 135.42 / 135.56 |
| HLS 1 | 169.28 / 153.46 / 137.84 | 167.55 / 140.30 / 140.43 | 163.90 / 144.41 / 138.58 | 160.26 / 147.09 / 147.23 |
| 4K 1 | 203.05 / 167.86 / 150.70 | 226.64 / 151.02 / 151.16 | 231.63 / 182.14 / 150.53 | 233.83 / 163.59 / 163.59 |
| HLS 2 | 182.40 / 167.10 / 158.45 | 182.56 / 159.87 / 154.61 | 179.15 / 161.81 / 142.15 | 186.41 / 166.53 / 163.20 |
| 4K 2 | 206.66 / 175.36 / 157.62 | 220.85 / 153.33 / 153.48 | 215.72 / 162.92 / 143.95 | 239.78 / 172.31 / 172.45 |

All four runs passed all 216 flag checks each. The 24 room image pairs changed. Each cast advanced and returned to empty transport. No matching incident. The median paired difference at ten seconds favored 112 by 6.70 MiB, with lower PSS on seven of ten exits. The two room readings improved by 4.57 and 6.17 MiB. After Home, 112 had **higher** PSS in eight of ten comparisons, with a median paired increase of 3.07 MiB and a maximum of 28.50 MiB. Playback PSS was also higher in eight pairs, by a median of 3.95 MiB over all ten pairs. Some differences predated cleanup. Results varied even for identical packages. Withhold this policy from the final build and test whether ordering the free-page hint before collection changes the result.

### Returning free pages before idle collection

Private AArch64 build 115 used `4802d4b`, the room data of 112 and a change in ordering. It asks the existing native module to return free pages before the optional idle collection. A successful collection permits a final trim. There is still just one collection per retired session. No extra Home or playback timer. Same SDK, [isolated build and package checks](#how-a-warm-return-repeated-a-live-outage). SHA-256 `b77a405317f7586667f827fb6505d474e3e83adab381e88449b7f27f580a20a2`.

Repeated the five [quiet exits](simulator.md#quiet-library-after-back) twice on empty guests. Compared in order with the two earlier 105 runs. Both 115 runs followed the original two pairs, so ordering and other run variation remain possible. All 432 flag observations, 12 moving room pairs and eight cast clocks passed. The process survived each Home with no transport on return and no matching crash report. Main PSS in MiB follows the same 4.5 s / 10 s / background convention.

| Media | First 115 run | Second 115 run |
| --- | --- | --- |
| Rolling room | 161.43 / 132.65 / 132.79 | 160.06 / 135.57 / 135.69 |
| HLS 1 | 162.72 / 143.35 / 142.00 | 160.02 / 141.88 / 142.02 |
| 4K 1 | 234.79 / 151.16 / 145.89 | 197.16 / 155.43 / 155.56 |
| HLS 2 | 176.46 / 146.03 / 146.16 | 183.45 / 151.66 / 149.79 |
| 4K 2 | 203.50 / 149.27 / 149.23 | 205.47 / 157.80 / 154.99 |

All ten library observations at ten seconds were lower than their [matched 105 values](#reversing-the-quiet-library-comparison). The median paired saving was 10.13 MiB. The two medians were 162.37 and 147.65 MiB. Mean USS fell from 132.15 to 118.44 MiB. For the rolling room alone the mean at ten seconds fell from 140.74 to 134.11 MiB. The median paired difference during playback was 0.48 MiB higher on 115, with five lower readings and five higher.

After the subsequent Home, mean main PSS rose from 144.50 to 145.41 MiB, median from 143.05 to 146.02 and maximum fell from 158.45 to 155.56. Mean USS rose from 116.98 to 117.37 MiB. Seven background readings were higher. This supports earlier reclamation in the library. It does not establish a background improvement. Keep the budget warning and test Home directly during longer playback.

Two assertions for call order and a failing first trim failed on `4802d4b`. On `dfac1b3` seven focused cases passed, including late release, rapid replay, Home, remote input and an unavailable or throwing collector. Node 24.24.0 on the host passed `npm run typecheck`, `npm run format:check`, `npm test`, `npm run test:client` and `npm run test:soak`. The isolated `sh docker/check.sh` passed strict application checks with the 44 known vendor diagnostics, formatting and 13 + 101 + 26 tests with no failures, skips or cancellations, matching the host.

### Local build 116

Exported `dfac1b3d023b67afd5c0f1aea17c7b3a319b6a1e` on `perf/background-memory` with `git archive` into a new directory. Compared all 123 source files with the archive after both builds. No extra inputs outside the output directory. Used SDK 2.0.15159, the pinned lockfile and the default production media paths. No room fixtures, memory logging or allocator settings. The existing Async Storage and W3C Media compatibility metadata warnings remained.

```sh
mkdir -p dist
docker compose run --build --rm -T -e BUILD_NUMBER=116 -e VEGA_TARGET=aarch64 build sh docker/build.sh
docker compose run --build --rm -T -e BUILD_NUMBER=116 build sh docker/build.sh
(cd dist && shasum -a 256 -c bilibili-vega-1.0.1-116-*.vpkg.sha256)
```

| Local package | Bytes | SHA-256 |
| --- | ---: | --- |
| `bilibili-vega-1.0.1-116-aarch64.vpkg` | 2,040,302 | `7e6f4e0422593f93e3083bd06de2998f636f81a3b8324d40010d26ff052fbb97` |
| `bilibili-vega-1.0.1-116-armv7.vpkg` | 2,001,065 | `bd08000f9c2f190c94fd775daaa54859f2771a49c35fea0a4569bdaa69d8a21a` |

Both builds passed application types, VPT, ABI and all 14 package entry checks. Copied the packages and sidecars to the local ignored `dist/` without replacement. Rechecked SHA-256 and byte equality. Repeated `vpt validate --validate-third-party` and `vpt unpack` with the host SDK. Scanned all 18 unpacked files per target for the private room markers, native instruments and allocator override. No matches. The same scanner detected the room, test playlist, memory probe and `mallopt` in 110. ARMv7 is packaging evidence only. No hardware installation or publication.

### Build 116 public live session

Selected the first public CS2 live search result as a guest, using the clean AArch64 build 116 and an empty profile. Used three ten-minute [observation windows](simulator.md#live-quality-and-media-errors) in one process. The menus between windows were excluded. Recorded media flags every second, retained each fifth memory sample and checked one two-second image pair per minute. The first and last quality menus showed Auto at tier 250 on line 1 of 2.

| Window | Full / partial / empty flags | Main PSS median / P95 / max in MiB | USS median / P95 / max in MiB |
| --- | --- | --- | --- |
| Off | 600 / 0 / 0 | 174.44 / 185.43 / 187.05 | 148.67 / 159.65 / 161.27 |
| Danmaku only | 600 / 0 / 0 | 191.03 / 197.04 / 197.12 | 165.26 / 171.28 / 171.35 |
| Chat only | 600 / 0 / 0 | 191.11 / 193.36 / 194.98 | 165.34 / 167.59 / 169.22 |
| Combined | 1,800 / 0 / 0 | 189.50 / 194.90 / 197.12 | 163.73 / 169.14 / 171.35 |

All 30 picture pairs changed. Player statistics showed zero observed drops at the four checks. All 360 memory samples arrived. Maximum interval within a phase was 5.009 seconds. Main swap PSS and DRM were zero. Sampling cannot rule out short stalls or establish TV frame rate. On the first Home, media was clear by 1.91 seconds. Main PSS at 58 seconds was 162.72 MiB. Launch after one minute restored visibility in 0.179 s and three flags in 4.002 s. The picture changed. The [103 public session](#build-103-long-cs2-session) had different stream conditions. Neither the 10.86 MiB difference at 58 seconds nor the timing difference isolates a code change.

**Chat failure.** The first five minute checks with chat open detected a connection and a message row. The final five could no longer confirm connection. A separate check matched the incomplete-data error label with ten old rows still visible. The player kept advancing. No chat payload, identity or original packet was retained. A wire-level cause is unknown.

Repeated Home twice for one minute in the same process. The three media flags returned after 2.758 s and 2.500 s. The picture changed both times. All ten follow-up readings on each visit were full. Both menus showed Auto at 250 on line 1 of 2. Main PSS at 58 seconds was 164.365 and 165.311 MiB. All three direct Home readings exceeded the [background budget](https://developer.amazon.com/docs/vega/2.0/faq).

Back restored the first search result and cleared media by 1.91 seconds. PSS was 184.83 MiB at 4.5 seconds and 170.31 MiB at 5.5 and ten seconds. After 25.5 seconds on the card, pressed Home for a minute. PSS at 58 seconds was 170.21 MiB. The same process returned to the card without playback. No matching crash report, media or cleanup error.

### Chat after incomplete events

The [116 session](#build-116-public-live-session) reproduced a visible failure. Inspection found that one incomplete packet closed the socket and healthy periods never replenished the three retries. Reproduced with synthetic plain and compressed packets, then alternated complete events and bad lengths on one authenticated socket. Also tested consecutive malformed events, reconnects separated by a healthy minute, denied and incomplete handshakes, short headers, oversized data, excessive nesting and late callbacks. No real payloads or writes.

The original test failed at the first partial frame. The long recovery test also failed when a later outage used the second retry delay. The first combined test of healthy traffic and authentication-only failures accidentally carried a spent retry from one scenario to the next. Split those scenarios. A separate short-header assertion then exposed ignored partial headers. On `7c557d3` the [chat policy](../Architecture.md#live-playback-and-controls) discards the incomplete remainder of the current message without retaining fragments. A complete event at least one minute after authentication renews retries. Three incomplete messages without a complete event still close the socket. Authentication failures and size limits remain immediate.

`node --require ./tools/register.cjs --test --test-name-pattern='chat|socket|room response|reconnect|handshake' tools/soak.test.cjs tools/client.test.cjs` passed ten tests. The full host commands and `sh docker/check.sh` both passed strict application types, formatting and 13 + 101 + 33 tests with no skips or failures. The 44 vendor diagnostics are unchanged. Repeat the [public chat checks](simulator.md#live-quality-and-media-errors) and verify changing messages, memory and resume again.

### Local build 117

Exported `7c557d33a121cdb0b246cf8405d379ee1335c410` to an empty directory. The only runtime change since 116 is in `liveChat.ts`. Followed the [build 116 commands and checks](#local-build-116) with `BUILD_NUMBER=117`, once with `VEGA_TARGET=aarch64` and once with the default ARMv7 target. Used the same SDK 2.0.15159 and host. Strict application checks, VPT validation, ABI and all 14 package entries passed for each. The same vendor compatibility notices appeared. The 123 files still matched the archive. Both copies in the ignored local `dist/` and their sidecars matched the originals. Independent SDK validation and extraction succeeded. No test markers, memory probes or allocator override in the 18 extracted files per target.

| Local package | Bytes | SHA-256 |
| --- | ---: | --- |
| `bilibili-vega-1.0.1-117-aarch64.vpkg` | 2,041,787 | `cf0c8cc143f3e00c147873605c9342da6509372277b145977d4fe3b875c47e12` |
| `bilibili-vega-1.0.1-117-armv7.vpkg` | 2,001,048 | `302028bbae462641e239b7b37d7062d6f753a30bc8786b2d4089b9e391ad5816` |

The AArch64 package was verified before every installation in a new, empty simulator. The ARMv7 checks were offline. No real device, account, external publication or replacement.

### Build 117 interrupted run and audio control

Opened the first CS2 guest result in 2.751 s to two consecutive full polls. The picture changed. On Auto with tier 250 on line 1 of 2 the first ten minutes passed all 600 media checks and ten image pairs. Main PSS was 174.47 / 186.74 / 187.25 MiB. During minute seven with danmaku, only 31 of 60 checks were full, nine partial and 20 empty. The run stopped after 20 consecutive empty readings at second 429 of that window. Retry was focused. The filtered observer counted 14 audio sink callbacks, two media errors and one fallback. No Home, library collection or concurrent build preceded the incident.

Pressed Retry. All three flags returned after 3.505 s. A picture pair changed, but only one flag remained at its last read. The app returned to Retry and the cumulative counts reached 28 audio sink callbacks, four media errors and two fallbacks. Back restored the search result. Kept this as a failed live run, separate from completed sessions.

Used [the same H.264 packet comparison](simulator.md#live-quality-and-media-errors) on this guest. Remuxed the synthetic `flash.mp4` with `ffmpeg -nostdin -n -i flash.mp4 -map 0:v:0 -an -c:v copy -movflags +faststart videoonly.mp4`. The video stream SHA-256 was `8e062262afb8dfc2871e20f64d93c61b41b205c88b4c7950c9c5d5fbbfd53bf9` in both. Temporarily served the video-only copy on a spare fixture route. Checked transport every two seconds to 26 s and sampled three pairs of images.

| Same 117 AArch64 package | Last position | Changed pairs | Additional sink callbacks / media errors |
| --- | --- | --- | --- |
| Affected guest, H.264 + AAC | Stopped at 8 s | 2/3 | 7 / 1 |
| Same process, H.264 alone | Playing at 26 s | 3/3 | 0 / 0 |
| Same guest after terminating and relaunching only the app, H.264 + AAC | Stopped at 8 s | 2/3 | 7 / 1 |
| Empty new guest, H.264 + AAC | Playing at 25 s | 3/3 | 0 / 0 |

The video-only session had the expected two flags throughout. The fresh AAC control passed all 13 three-flag checks. Stop cleared transport after each run. No matching crash report. Restored the unchanged fixture routes. This follows the [earlier audio failure across versions](#audio-failure-after-switching-episodes) and implicates audio output in that simulator boot. It does not identify a host cause or establish TV audio behavior. Retained bounded retry with the visible Retry action. An app restart alone did not clear this condition.

### Build 117 completed public live session

Used a new AArch64 guest after the [audio control](#build-117-interrupted-run-and-audio-control). A missing search field in the automation tree required focusing the input and reading it again. Opened the first public CS2 result. OK to the first of two consecutive full readings took 2.753 seconds. The picture changed. One empty focus sample interrupted the setup before timing playback. The next read showed the expected Statistics button and full media flags. Added bounded rechecks to the private driver. Restarted all three [ten-minute windows](simulator.md#live-quality-and-media-errors) from the beginning without changing the installed package.

| Window | Full / partial / empty flags | Main PSS median / P95 / max in MiB | USS median / P95 / max in MiB |
| --- | --- | --- | --- |
| Off | 600 / 0 / 0 | 179.79 / 186.93 / 187.88 | 154.30 / 161.43 / 162.38 |
| Danmaku only | 600 / 0 / 0 | 191.57 / 196.29 / 196.32 | 165.87 / 170.60 / 170.62 |
| Chat only | 600 / 0 / 0 | 197.65 / 201.73 / 202.20 | 171.95 / 176.03 / 176.50 |
| Combined | 1,800 / 0 / 0 | 191.57 / 200.58 / 202.20 | 165.87 / 174.89 / 176.50 |

All 30 image pairs changed. The player clock advanced from 1:07 to 31:49 including menu time. Four checks showed Auto at tier 250, line 1 of 2 and zero observed drops. Received all 360 main memory samples with at most 5.005 s between readings within each phase. Main swap PSS and DRM were zero. This is one broadcast with fixed overlay order. Compared with [build 103](#build-103-long-cs2-session), median PSS was 6.01 MiB lower and peak was 13.15 MiB lower. The two public sessions were not synchronized, so these are observed differences only.

All ten scheduled chat observations showed connected status and visible rows, compared with five of ten on 116. Three of ten five-second pairs changed. None showed the incomplete-data label. A separate minute-spaced series had seven reads with connected status and rows, plus one empty read. All five pairs with rows at both ends changed. This confirms fresh events during the sample. It cannot establish that this broadcast delivered the same malformed bytes as the earlier run. No content retained.

On three one-minute Home visits, measured from launch dispatch to the first of two full flag readings at 250 ms intervals. Each return kept the same process. All three image pairs changed. All 20 additional one-second readings after visits two and three were full. The final quality menu still reported Auto at 250 on line 1 of 2. The player did not need a fallback in this run.

| Visit | First background with zero flags (s) | Main PSS at 58 s (MiB) | First visible (s) | Ready (s) |
| --- | ---: | ---: | ---: | ---: |
| After the three windows | 1.904 | 165.42 | 0.233 | 2.255 |
| Repeat 1 | 1.901 | 168.86 | 0.211 | 2.251 |
| Repeat 2 | 0.403 | 170.91 | 0.217 | 2.260 |

All three background observations exceeded budget. The first was 8.16 MiB below the first [103 reading](#build-103-long-cs2-session). The additional 5.50 MiB across the three visits merits a longer repeat series. Three readings cannot establish unbounded growth. Readiness is a playback-state measure, with motion checked separately. The public room did not recreate the earlier slow route. Use the [controlled comparisons](#return-with-a-stale-backup) for that case.

Back restored the first result and cleared all flags by 0.90 s. Main PSS fell from 188.90 MiB at 4.5 seconds to 171.85 at 5.5 and ten seconds. At 25.5 seconds it was 171.82. The within-visit drop includes the old allocator hint. After another minute on Home, the 58-second reading was 171.95 MiB. The same process returned to the result with no media. The filtered observer showed no sink, player or cleanup errors on this boot. No matching crash report.

### Build 117 remote and on-demand playback

Fresh AArch64 profile with the [same Popular grid and public episode](#build-103-guest-playback-and-focus). All 12 moves in three Right, Down, Left, Up circuits reached the expected cards and returned to the initial focus. Median / P95 / maximum were 349 / 395 / 395 ms from dispatch to observed focus, compared with 371 / 411 / 411 ms on 103. This includes VDA, Appium and polling. It cannot establish a change in frame time on a TV.

Opened `ep32374` through Search. The first full reading of two consecutive checks arrived after 2.753 s, followed by a changing picture. The DASH clock advanced from 9 to 55 seconds over a 45-second observation with controls open. All 46 one-second observations were full. Both image pairs changed. PSS was 148.87 / 151.96 / 152.03 MiB and USS was 124.03 / 127.12 / 127.19 MiB. First Home cleared flags by 0.86 s. PSS at ten seconds was 141.145 MiB, against 143.67 MiB on 103. Waited 12 seconds before launching again.

Continue Watching retained focus with all six reads empty over 2.52 seconds. After OK the first single flag arrived at 6.53 s, followed by three at 6.76 s. The older 103 run took 2.32 s. The picture changed and the clock advanced from 63 to 74 seconds. Back restored the original card with empty flags by 0.91 s. Main PSS was 154.26 MiB at 4.5 seconds and 147.03 at 5.5 and ten seconds.

Reopened the same episode. One automation read missed the editable field. A second read confirmed the query was already entered before submission. Repeated Home twice. Both prompts stayed at zero flags for six checks over 2.5 seconds each. PSS after ten seconds away was 149.585 and 152.698 MiB. OK restored three flags in 2.253 and 2.502 s. The clock advanced from 94 to 102 and 111 to 119 seconds across the two visits, with motion. Same process, no matching incident, media error or sink callback. The first slow return did not repeat. Its cause remains unknown.

### Build 117 and 103 package comparison

Rechecked both local AArch64 packages against their SHA-256 files. Used [103](#local-build-103), [117](#local-build-117), 117 and 103 in that order on four empty Apple Silicon SDK 2.0.15159 profiles. No source overrides, host builds or in-app probes. Immediately before the first cast, the Popular screen used 100.41 / 100.39 MiB on the first pair and 101.27 / 101.26 MiB on the second pair, listed as 103 / 117. Followed the [same simulator protocol](simulator.md#comparing-background-reclamation) on each. Played HLS three times, then 4K MP4, HLS and 4K MP4 with direct Home. Followed with a 4K and an HLS exit to the library before Home. Matched first runs and second runs in media order. Compared main-process PSS and USS in MiB.

All 32 clips advanced from 2–3 to 14–15 seconds. All 288 media checks from three seconds onward were full. Each Home reached background with zero flags by 1.91 seconds. Every launch returned to the same process with no flags, empty transport, zero position and zero duration. No late starts, corresponding crash reports or observed media or cleanup errors. Main swap PSS and DRM stayed at zero.

The two build columns show medians. The change column is the median of the individual differences (117 minus 103). A negative value means lower usage on 117. All measurements are in MiB.

| Path and sample | Pairs | 103 | 117 | Paired change | Lower on 117 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Before direct Home, PSS at 15.25 s of playback | 12 | 184.21 | 188.13 | +1.44 | 5 |
| Direct Home, PSS at 7.8 s | 12 | 152.38 | 153.16 | −0.26 | 8 |
| Direct Home, USS at 7.8 s | 12 | 124.02 | 124.96 | −0.40 | 8 |
| Library, PSS at 4.5 s after Back | 4 | 206.94 | 210.94 | +1.81 | 1 |
| Library, PSS at 10 s after Back | 4 | 176.42 | 168.99 | −10.08 | 4 |
| Library, USS at 10 s after Back | 4 | 148.30 | 140.73 | −10.22 | 4 |
| Home from library, PSS at 7.8 s | 4 | 165.74 | 169.13 | +0.76 | 2 |

Ten seconds after Back, the paired PSS savings ranged from 2.46 to 13.14 MiB. Both media types and both orders favored 117. On direct Home the paired change ranged from −7.99 to +7.85 MiB. On Home after Back the two HLS readings were lower and both 4K readings higher. This supports earlier reclamation at the idle library. The comparison does not establish lower background or playback memory. These short clips do not predict sustained public live use.

### Repeated live returns on a controlled stream

The [three public Home readings](#build-117-completed-public-live-session) rose by 5.50 MiB. Repeated the action using [diagnostic 115](#returning-free-pages-before-idle-collection) on a new SDK 2.0.15159 AArch64 profile. This uses the same player and release logic with synthetic room responses, no chat or overlays and no in-app memory instrumentation. It is separate from the unmodified package tests.

Followed the [12-visit protocol](simulator.md#repeated-home-during-the-same-live-session). One initial open, 180 seconds of observation and 11 further 12-second windows produced 312/312 full readings. All 30 picture pairs changed, including the initial open and the final return. Each launch reached the same tier on line 1. After the first open at 1.255 seconds, the 12 returns took 0.503 to 0.505 seconds, median 0.504. Each Home reached zero flags by 1.905 seconds. All visits retained the same process. No observed release or media error and no matching crash report.

| Sample | Count | PSS median / P95 / max (MiB) | USS median / P95 / max (MiB) |
| --- | ---: | --- | --- |
| Foreground at five-second intervals in each window | 69 | 159.22 / 180.83 / 185.57 | 131.04 / 152.67 / 157.41 |
| Ten seconds after Home | 12 | 147.86 / 154.59 / 154.59 | 119.71 / 126.45 / 126.45 |

Background PSS in order was 134.28, 135.54, 137.62, 140.14, 143.07, 147.30, 148.41, 149.78, 151.51, 153.89, 154.59 and 154.39 MiB. It rose 20.11 MiB from first to last. USS rose by the same amount, from 106.13 to 126.24 MiB. Main swap PSS and DRM stayed at zero. The final background PSS was 63.59 MiB above the initial synthetic library. Back from the final return restored the first card with no media and 158.24 MiB PSS after about ten seconds. Growth slowed on the last two visits. This sequence alone cannot distinguish live objects from reusable pages.

### Tracking retired players across Home

Built an AArch64 diagnostic 118 in an isolated archive of `7c557d3` with the [same synthetic room data](#how-a-warm-return-repeated-a-live-outage). Used SDK 2.0.15159 and the same Docker release command with `BUILD_NUMBER=118`. Application types, VPT, ABI, 14 entries and the local SHA-256 check passed. Diagnostic SHA-256 `c7ea780bf38722e34ab1fe8e3db702e6d2bab775cfd270694bc81f3eb3c097cc`. Kept the native memory probe, temporary codegen output and package outside the checkout.

Repeated the [12 visits](simulator.md#repeated-home-during-the-same-live-session) in a new guest. In this copy only, kept weak references to the video element, adaptive player, source description and assigned MediaSource. Counted live references, read the React Native heap counters, and collected numeric totals for process memory, thread count and the [C library allocator](https://sourceware.org/glibc/manual/2.41/html_node/Statistics-of-Malloc.html). Scheduled one reading 1.45 s after the background callback began. Read again at the start of the next active callback before rendering a new player. The external ten-second readings remain the primary measure. Instrumentation can affect allocation and timing.

All 312 one-second observations had three flags. All 30 picture pairs changed. Each Home cleared all media flags by 1.91 seconds. The 12 automatic returns kept the same process. Readiness was 0.504 s at the median, 1.507 s at P95 and 1.507 s at maximum. Back after the last return restored the card with zero media flags and 163.33 MiB PSS. Main swap PSS and DRM were zero.

| External observation | Count | PSS median / P95 / max (MiB) | USS median / P95 / max (MiB) |
| --- | ---: | --- | --- |
| Foreground on the same five-second schedule | 69 | 160.46 / 182.63 / 184.26 | 131.95 / 154.11 / 155.74 |
| Ten seconds after Home | 12 | 149.28 / 159.70 / 159.70 | 120.77 / 131.19 / 131.19 |

External PSS rose from 133.55 to 159.70 MiB across Home visits, up 26.14 MiB before rounding. It ended 68.32 MiB above the initial idle screen. USS rose from 105.04 to 131.19 MiB. The [uninstrumented run](#repeated-live-returns-on-a-controlled-stream) also showed growth. The runs used different packages, so differences between their absolute values cannot measure the cost of the counters.

| Inside the process before rendering again | Return 1 | Return 12 | Change in MiB |
| --- | ---: | ---: | ---: |
| Process PSS | 133.50 | 159.65 | +26.15 |
| Private dirty pages | 56.25 | 82.40 | +26.15 |
| PSS of anonymous mappings at least 2 MiB in size | 37.71 | 62.27 | +24.56 |
| JS heap used | 2.2927 | 2.2969 | +0.0042 |
| JS heap capacity | 8.00 | 8.00 | 0.00 |
| Allocator bytes in use | 25.53 | 28.03 | +2.50 |
| Allocator free space | 33.17 | 92.00 | +58.83 |
| Direct mappings reported by the allocator | 2.48 | 2.48 | 0.00 |

None of the tracked wrappers were reachable via their weak references on any of the 24 reads. This does not prove destruction of every native allocation. The rows overlap and should never be added. Allocator free space can include pages already returned to the OS. The large anonymous ranges account for most of the growth, but size alone cannot identify a specific owner. Replacing the TypeScript player policy would leave this issue unresolved unless ownership changes as well.

In that same process, pressed Home four more times from the synthetic library without starting playback. Each time, spent 11 seconds away, returned to the first card, checked again after three seconds and left it idle until seven seconds. The four background PSS samples at ten seconds were 163.48, 164.11, 164.24 and 164.25 MiB. All four had zero flags and no new player initialization. JS heap used before rendering again rose from 2.62 to 4.81 MiB within the same 8 MiB capacity. There is no requested media collection on this path. The four visits add context for ordinary UI activity after playback. They use a different screen and duration and cannot serve as a matched baseline for the player. No matching incident, media error or release warning.

Six of the 12 timed readings during live Home visits had 50 threads, compared with 42 on every return. The other six timed readings already had 42. The earlier [extra collection after 400 ms](#does-a-second-collection-help-after-home) may therefore have preceded the exit of some threads. Test one later allocator request without a second JS collection before changing the policy.

### Can a later native trim reclaim the difference?

Built diagnostic 119 from the [118 inputs](#tracking-retired-players-across-home). Only the private counter module changed. Used the same isolated AArch64 Docker command with `BUILD_NUMBER=119`, SDK 2.0.15159 and a fresh guest. Application types, VPT, ABI, package contents and SHA-256 all passed. Diagnostic SHA-256 `d9b020fd663c881ec6c928c1ee821d24639c108cdbf27b6577c2fa5f555254bf`.

After Home, scheduled one extra call to the existing C++ `releaseFreePages()` at 6.5 seconds. If the active callback arrived before the timer ran, measured it there before restoring the player. Allowed just one call per visit with no second JS collection. Recorded delay from the background callback, thread count, synchronous duration and process PSS immediately before and after the call. Followed the same 12-visit schedule and kept the external ten-second samples separate from these measurements.

All 12 extra calls ran 10.775–10.815 seconds after the callback began. Ten ran from the active callback and two from a delayed timer. Each observed 42 threads. No extra call ran before the ten-second background sample. The median within-call PSS reduction was 0.166 MiB (range 0.105–0.246) with a median call time of about 0.25 ms. This small effect cannot explain the difference between profiles. Rejected the timer and the extra return-time call.

All 312 foreground checks and 30 motion pairs passed. Automatic return times were 0.505 / 1.504 / 1.504 seconds at median / P95 / maximum. All visits retained the process. All flags cleared within 1.91 seconds after Home. The same 69 foreground samples gave main PSS of 159.61 / 178.80 / 181.46 MiB and USS of 131.59 / 150.76 / 153.43 MiB. The 12 background samples gave PSS of 145.60 / 152.70 / 152.70 MiB and USS of 117.58 / 124.68 / 124.68 MiB. Final background PSS was 20.73 MiB above the first visit and 61.34 MiB above the initial idle screen. The player weak references were empty at all 24 checkpoints. No matching incident or media or release warning.

This run, the [first controlled series](#repeated-live-returns-on-a-controlled-stream) and the [instrumented repeat](#tracking-retired-players-across-home) all reproduced a rise of at least 20 MiB over 12 exits. They do not establish unbounded growth or predict when Vega will reclaim the application. The extra trim, process-wide allocator experiment, counters and synthetic live responses are excluded from both build 117 packages.

### Build 117 handoff

- Resume on `perf/background-memory`. The last runtime revision is `7c557d33a121cdb0b246cf8405d379ee1335c410`. Later commits in this pass only update documentation. Use [local build 117](#local-build-117) from the ignored `dist/` directory. Builds 118 and 119 were disposable diagnostics. The [published 1.0.1 build 90](#delivery-verification--101-build-90) is unchanged. No push, remote CI run, physical installation, replacement or signed-in testing in this pass.
- Ran `sh docker/check.sh` again after the last guest stopped. Strict application types and formatting passed with 44 known vendor diagnostics. All 13 + 101 + 33 tests passed, with no skips or cancellations. `git diff --check f13e2a9` passed. Verified all eight local package sidecars with `shasum -a 256 -c` for both targets of builds 90, 103, 116 and 117. Stopped Appium and all loopback origins. The virtual device reported stopped and disconnected.
- Keep the warm live route, delayed quiet-library cleanup and bounded chat recovery. [Direct Home memory](#build-117-and-103-package-comparison) remains the main issue. The next useful experiment is a supported native allocation profile during the same repeated stream with snapshots at the first, sixth and twelfth returns. Check live allocation sizes and call sites alongside anonymous PSS. Distinguish memory held by live buffers from allocator fragmentation before changing languages, buffer depth or retry deadlines.
- Retain TypeScript and C++ pending device evidence. Apply the [language criteria](../Architecture.md#language-choice-for-memory-work) only when testing on the target TV is authorized. Recheck the [interrupted audio session](#build-117-interrupted-run-and-audio-control) and the [single slow confirmed DASH return](#build-117-remote-and-on-demand-playback) if either recurs. Simulator results cannot certify physical memory, audio sync, input lag or frame rate.

## Native heap investigation

Started from `648450f8e72867c20d306780bb9056d08edbbcba` on `perf/background-memory`. The runtime at that point was [build 117](#local-build-117). Fetched origin and upstream separately. All runs below use new, empty Apple Silicon AArch64 simulator profiles with Vega SDK 2.0.15159. No physical device or signed-in account. Use a conservative threshold of **150,000,000 bytes** (143.05 MiB) for main-process PSS. This is our comparison rule for the [150 MB background budget](https://developer.amazon.com/docs/vega/2.0/faq). It does not reproduce the system's full accounting or predict a kill.

The simulator's bundled Heaptrack recorder in raw application mode captured part of startup on the ordinary build 117. The app exited before becoming visible, including with an extended launch timeout. Clearing the component's debug mode restored a normal visible launch in the same guest. Excluded these launches. No playback call stacks were available. Used [allocator and mapping snapshots](simulator.md#locating-retained-anonymous-pages) in disposable builds instead.

### Where the retained pages appeared

Built diagnostic 120 with the six synthetic rooms, the original player settings and a read-only native counter method. Ran `docker compose run --build --rm -T -e BUILD_NUMBER=120 -e VEGA_TARGET=aarch64 build sh docker/build.sh` in a private archive. Strict application types, VPT, ABI and 14 entries passed. Local SHA-256 `4507b5ab590fd74d1fcdee81bf3cf5e9c39e1a08c01ac455bbee91c4a706146d`.

Repeated the [12 visits](simulator.md#repeated-home-during-the-same-live-session) with both overlays off. The rolling 1080p60 fMP4 stream stayed at tier 10000 on the first line for all 13 opens. All 312 one-second checks had three media flags. All 30 picture pairs changed. The 12 automatic returns took 0.59 s at median and 0.63 s at maximum, measured at completion of the first full poll on a 250 ms schedule. Home cleared the flags within 1.98 s. Back restored the first card without media in the same process. No observed media or cleanup warnings. The incident export succeeded with zero files.

Main PSS at ten seconds after Home was 132.31, 136.46, 139.53, 141.49, 143.21, 144.64, 146.48, 146.54, 146.03, 145.38, 146.56 and 148.38 MiB. Four readings were within the target. USS rose from 104.22 to 120.29 MiB. The 69 five-second foreground samples gave PSS of 160.66 / 174.16 / 175.14 MiB at median / P95 / maximum. These numbers include instrumentation. Compare product builds separately.

| Just before rendering again, MiB | Return 1 | Return 6 | Return 12 |
| --- | ---: | ---: | ---: |
| Process PSS from mapping totals | 132.38 | 144.60 | 148.38 |
| Private dirty pages | 55.53 | 67.80 | 71.54 |
| Main heap PSS | 4.02 | 4.46 | 5.29 |
| Secondary heap PSS | 30.89 | 42.67 | 45.57 |
| Other mappings, including files | 97.46 | 97.47 | 97.51 |
| Allocator bytes in use | 25.51 | 26.71 | 28.08 |
| Allocator free bytes | 28.29 | 80.78 | 106.70 |
| Direct allocator mappings | 2.48 | 2.48 | 2.48 |

At each return the protected sizes of all 31 secondary heaps matched the 31 aligned anonymous mappings, including multiplicities. The two main heap ranges together matched arena zero. The secondary mappings accounted for **14.68 MiB of a 16.00 MiB increase** inside the process. The allocator's bytes in use grew by 2.58 MiB across all arenas. Its free count grew much more than resident memory because free space can already be nonresident. The rows overlap. This locates most of the growth in allocator-managed pages. It cannot identify a particular allocation call, prove an unbounded leak or show what a language rewrite would save.

### Separating the first download from playback

Used the same archive and command with `BUILD_NUMBER=121`. Application types, ABI, VPT, 14 entries and SHA-256 passed. Local diagnostic SHA-256 `5fded33cbc2b6f3d53e6d23ad823eddba74c045e339eaff21060d25395459ec2`. A private response filter held the first large segment for 1.6 s. No other large fragment crossed that gate during the wait. The first fragment was 1,322,910 bytes. Sampled before its request, at the end of the hold, 5.2 s after releasing it and before rendering on return. The initial open took the allocator from 27 to 29 to 32 arenas. Compare individual arena numbers only after the count stabilized and only inside this run.

The first download added one direct allocation of 1,312 KiB. Subsequent opens had 2.48 MiB in direct allocations before and after that first download. On plays 2–6, arena 12 rose from 0.76–0.90 MiB PSS to 2.83–4.16 MiB at the gate, then fell to 0.73–0.85 MiB by the next return. Other arenas first grew **after** the gate. On play 4, arena 16 stayed at 256 KiB through the hold, reached 3,452 KiB during playback and retained 2,396 KiB on return with about 11 KiB in use. Its remaining free space was mostly outside the size bins. This is consistent with free space at the end of an arena. The later interval includes more downloads, media processing and rendering. It cannot distinguish a decoder from a networking or display thread.

Observed 24 seconds after the first play and 12 seconds after each of five subsequent returns, plus a final return and Back. All 84 checks and 13 picture comparisons passed. Six Home readings ranged from 130.10 to 142.46 MiB. No media or cleanup warning. The incident export contained zero files. This shorter, deliberately delayed run is for attribution only.

### Testing smaller media writes

In diagnostic 122 only, capped the data supplied to each MSE append at 256 KiB, waiting for each update before the next write. Used the original full network responses. Fixed an escaped newline and used the pinned player's byte-view helper after its compiler rejected direct `ArrayBuffer.slice`. The final private build used the same command with `BUILD_NUMBER=122`. Strict application types, ABI, VPT, 14 entries and local SHA-256 passed. Digest `cacc8dfdc298363420a71afb1bf58cc0b9a94df0c99c449c6d53560a8a06dced`.

Repeated the full [120 sequence](#where-the-retained-pages-appeared), including the original 180-second observation and 11 shorter windows. Both guests made 247 fragment requests, 208 playlist requests and 13 initialization requests on tier 10000, line 1. All 312 flags and 30 motion pairs passed on 122. All 12 returns kept the same process and Back restored the first card. Return median and maximum were 0.59 and 0.84 s. Home cleared all media flags within 1.98 s. No observed media or cleanup warning. The incident export contained zero files.

| Metric, MiB | Original writes, 120 | 256 KiB writes, 122 |
| --- | ---: | ---: |
| Foreground median PSS / USS, 69 samples | 160.66 / 132.57 | 150.87 / 125.81 |
| Foreground peak PSS / USS | 175.14 / 147.04 | 174.93 / 149.86 |
| First Home PSS / USS | 132.31 / 104.22 | 132.48 / 107.41 |
| Last Home PSS / USS | 148.38 / 120.29 | 151.28 / 126.23 |
| Secondary heap PSS, first to last return | 30.89 → 45.57 | 35.04 → 52.73 |

Six of 12 background samples on 122 met the target. The later ones exceeded it even with about 4 MiB less PSS in read-only and executable file mappings. Rejected the split. This experiment shows no reliable background saving and would complicate cancellation between partial writes.

### Does removing the overlay code help?

Diagnostic 123 used the 120 archive without the player overlay, mask and chat imports, comment download effect or SVG module declaration. Kept the test on the same room with the original write size. This comparison measured the cost of including dormant code. It did not measure a busy chat. The package was 418,103 bytes smaller than 120. The same build command with `BUILD_NUMBER=123` passed application types, VPT, ABI, 14 entries and SHA-256. Local diagnostic digest `ce66cee8a4ba0cc461ec01ca3dbfa639c968940dea377fc00fb4391c1b87d2c0`.

On the full synthetic sequence, the first Home gave 129.01 MiB PSS and 100.89 MiB USS, 3.30 and 3.33 MiB below 120. The sixth gave 140.32 and 112.21 MiB. The last gave **150.14 and 122.02 MiB**, both above the respective last readings on 120. Six of 12 were within the target. The matched secondary heaps rose from 29.54 to 49.38 MiB. Excluded an unmatched aligned 1 MiB mapping with just 20 KiB resident. Allocator bytes in use rose from 25.19 to 27.73 MiB.

All 312 checks and 30 motion pairs passed. The 69 foreground samples gave main PSS of 158.33 / 175.72 / 177.53 MiB at median / P95 / maximum. All 12 automatic returns kept the same process. Median return time was 0.61 s and maximum 1.61 s. Initial startup took 2.10 s. The run made 249 media requests on tier 10000, line 1. No media or cleanup warning and no incident files. The automation tree was missing the cards on one setup read before any key was sent. The final timed Back assertion also failed because it saw no focused card. Media had stopped. Without input, another incomplete tree was followed by three reads of the expected first card at its original bounds. Keep the failed assertion separate from the successful recheck. A subsequent profiler-only launch also exited before the UI appeared.

Removing features did not prevent the growth. Keep the controls and check whether ordinary sessions can avoid starting the SVG renderer. The project's production Babel and Metro transforms showed that building the shape table on module load accessed seven SVG component exports even with the mask hook disabled. Chat and mask decompression were already deferred.

### Local transfer size and playback controls

Built one private diagnostic 124 from the 120 inputs. It reads a test condition from loopback once before displaying the six cards. Kept the original quality, prefetch and buffer settings unless explicitly varied. The same AArch64 Docker command with `BUILD_NUMBER=124` passed application types, VPT, ABI, 14 entries and SHA-256. Digest `e402459c6150789817ce7b5ff63319d0209e8bafc1b349881fbdd55868e10c12`. None of the test selectors, private origins or counters belong in a release.

**Transfer size.** Used the [128 KiB local transfer control](simulator.md#separating-transfer-append-and-media-size), with a complete response passed to the unmodified media engine. Verified all 2,674 piece lengths across 247 fragments, with no missing or extra pieces. The original transfer took 247 requests. Main PSS at visits 1 / 6 / 12 was 131.15 / 142.99 / 148.95 MiB. Six of 12 met the target. USS rose from 102.87 to 120.68 MiB, matched secondary heap PSS from 29.04 to 45.67 MiB and bytes in use from 25.51 to 28.17 MiB. Growth continued despite smaller individual responses. Do not apply the additional requests to public media.

All 312 foreground checks and 30 picture pairs passed. The 69 foreground samples gave PSS of 161.95 / 174.95 / 175.64 MiB at median / P95 / peak. All returns kept the same process with a median of 0.58 s and maximum of 0.62 s. Flags cleared by 1.98 s, Back restored the first card and the incident export contained no files. No media or release warnings were recorded.

### Half an hour without live overlays

Diagnostic 127 used the same source and AArch64 command with `BUILD_NUMBER=127`. It kept the public guest APIs and player configuration. Added mapping counters before opening the player, after 1, 10, 20 and 29 minutes of the same player, and before mounting on each return. Application types, VPT, ABI, 14 entries and SHA-256 passed. Diagnostic digest `126ace520ddf27e332d3db16d036b07410b7693f428d7d0cd2526008472a5c6e`.

On a fresh guest, opened Live from Popular and searched for CS2. Selected the first room without enabling chat or danmaku. The first complete poll in a pair took 2.752 s. The 30-minute observation started after the initial picture check. **An interruption occurred.** Nine polls had a single flag and one had none between seconds 4 and 15. A new player opened without operator input. Both opens selected fMP4 at quality ID 250. The last 1,784 consecutive one-second checks were complete. The recovered clock reached 1,740 seconds after 1,740 seconds of wall time.

In total 1,790 of 1,800 one-second observations had all three flags. All 30 picture pairs changed. The 360 five-second samples, including the interruption, gave main PSS of 174.74 / 183.82 / 188.11 MiB and USS of 149.40 / 158.48 / 162.76 MiB at median / P95 / peak. These samples cannot establish continuous frame delivery or audio playback.

| Public guest, MiB | Before media | After 1 min | After 10 min | After 20 min | After 29 min | Return 1 | Return 2 | Return 3 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Internal PSS | 126.64 | 185.40 | 173.95 | 173.04 | 179.81 | 158.88 | 161.80 | 162.32 |
| Private dirty | 64.70 | 108.78 | 97.33 | 96.42 | 103.19 | 82.27 | 85.20 | 85.72 |
| Main heap PSS | 6.64 | 6.05 | 6.05 | 6.05 | 6.05 | 6.03 | 6.12 | 6.21 |
| Matched secondary heap PSS | 28.31 | 66.71 | 57.34 | 56.42 | 62.11 | 42.79 | 45.66 | 46.07 |
| Allocator bytes in use | 33.24 | 46.92 | 47.24 | 49.29 | 51.14 | 35.62 | 35.85 | 35.97 |
| Direct allocator mappings | 14.10 | 14.45 | 14.45 | 14.45 | 14.45 | 14.45 | 14.45 | 14.45 |

The first column precedes the original player. The four time columns refer to the recovered player. The return readings precede rendering. On the three one-minute Home visits, **external PSS at 58 s** was 158.85, 161.65 and 162.17 MiB. USS was 133.54, 136.34 and 136.86 MiB. All were above the PSS target, with zero media flags by 0.86, 1.90 and 1.91 s. Waiting from ten to 58 seconds saved less than 0.04 MiB each time. All three automatic returns kept the same process. The first full poll in a pair took 2.505, 2.757 and 2.757 s. All 32 follow-up checks and all six return picture comparisons passed. Back restored the first card with zero media flags. Down, Down, Up reached the second row, stayed there, then returned to the first.

Matched secondary heaps contributed 3.28 MiB of the 3.44 MiB rise across the three internal readings. Allocator bytes in use rose by 0.35 MiB. A further 14.10 MiB in direct allocations was already present **before** media setup. This is a reason to isolate the catalog. The [earlier public session](#build-117-completed-public-live-session) used a different broadcast and overlay schedule. Differences between those sessions cannot quantify what removing chat would save.

**Episode after the live session.** In the same process, opened `ep32374` as a guest. The search automation initially waited for a focused control while the input existed without app focus. Verified the selected category and term separately. Once playback started, all 60 initial checks were full. Twelve five-second PSS samples gave 178.31 / 180.04 / 180.04 MiB. Home cleared media by 1.91 s and left 165.93 MiB PSS and 140.42 MiB USS at 58 seconds. On return, a confirmation was visible with no playback flags. OK restored all three in 2.007 s. All 20 later polls passed. The initial image pair and the first after confirmation changed. A later pair had zero difference.

Reopened the episode. The first seek automation expected a duration in the preview. The preview displays only a target. Resumed at that preview and used the remote to seek to 54 s. Over 57.28 seconds of observation, the displayed time went from 56 to 114 seconds. All 57 polls were full. The sampled picture region changed in 40 of 56 adjacent pairs. It stayed unchanged over roughly 83–94 s of content. This does not by itself distinguish a still scene from missed video. Check the player frame counters over this interval. Back restored the original search card with no media flags. No matching warnings in the filtered stream. The SDK incident export contained zero files.

### Isolating catalog images

Built 128 from the 127 inputs with the same AArch64 Docker command using `BUILD_NUMBER=128`. Added a local condition selector, counts of requested and loaded covers, aggregate map categories, episode frame counters and a private binding to the [Vega image cache manager](https://developer.amazon.com/docs/vega-native-api/2.0/interfaces.IImageCacheManager.com_amazon_kepler_uitoolkit_view). Application types, VPT, ABI, the 14 entries and SHA-256 passed. Digest `6825e4084fed8ea44456152e0040a5a36e64a139fce8d94d66825292db493a26`.

On fresh guests, navigated from Popular to Live, then to the first CS2 live search result. The live landing page returned 12 cards even with a request for six. Search returned six. The full trace with all three lists recorded 24 successful 480 × 267 image loads before playback. Other traces started after Popular. Each room selected 10000 fMP4, with both overlays disabled. Compared 24 seconds of observations followed by an 18-second Home and one automatic return. These are separate live broadcasts. Only the independent image counts and the direct mapping differences should be used to estimate cover cost.

| Condition on 128 | Direct MiB before media | Direct MiB on return | Main PSS / USS at 15 s Home, MiB | Open / resume, s |
| --- | ---: | ---: | ---: | ---: |
| Original images | 13.94 | 14.29 | 155.95 / 129.70 | 1.51 / 1.51 |
| Clear unused images at player mount | 13.94 | 14.29 | 152.82 / 127.01 | 1.51 / 1.00 |
| Load just two initial rows | 11.14 | 11.50 | 146.35 / 121.38 | 2.01 / 1.00 |
| No posters, diagnostic control | 2.12 | 2.48 | 139.15 / 114.54 | 1.75 / 1.00 |

All four short trials passed 24/24 flags, three picture checks, background with zero flags by 1.91 s and automatic return in the same process. The first search card was present after Back. On the clear run the timed Back read had no focus. A separate read without input found the correct card. No matching warning, crash or reclamation file in these four guests. At the background sample, read-only and executable mappings ranged from 76.79 to 83.03 MiB across the four profiles. The total PSS difference is larger than the image contribution.

Hiding all posters reduced direct allocations by about 11.8 MiB both before playback and after returning. Deferring just the six extra images saved about 2.8 MiB. Both native memory-only clear tasks ran on the UI thread. Direct allocation size did not change across either call. A separate guest requested a 3 MiB image cache limit on the UI thread before the first page. Confirmed completion, but direct allocations were still 14.10 MiB at entry and 14.45 MiB on return. The hint governs eviction. It cannot force out referenced images. Excluded both native calls. The persistent cache was untouched.

That extra guest had 58/60 full playback samples, two partial samples and motion. At 58 s on Home, PSS was 161.35 MiB and USS 135.27 MiB. **The 25 s return check failed.** The app showed the offline room message, and no new live source was selected. One fallback warning. Back restored the search result. The player then opened `ep32374`. Over 100 one-second checks all flags stayed full. The sampled area was static again from roughly 84 to 95 s. The SDK frame total advanced from 2,170 to 2,442 with zero reported drops during this interval, and the image changed again afterward. This supports a still scene. It does not establish the simulator's display rate. No incident files.

The initial two-row experiment kept the 12 focus targets and moved down through all four rows and back in order. It loaded three more images on each of two upward moves. In `ebe88fc`, keep all covers reached on the current page mounted. Calculate the initial count from available height and saved position, then extend it when focus or scrolling reaches another row. A page change resets it. The two new regression tests initially loaded 12 instead of 6 and 8 instead of 4. After the change, `npm run format:check`, `npm run typecheck`, `npm test`, `npm run test:client` and `npm run test:soak` passed with the 44 known vendor diagnostics and 13 + 103 + 33 passing tests. Repeat navigation on the new code.

### Downloads without a media element

Used the same 120 synthetic inputs with independent network and playback paths and a snapshot of thread counters. Command as for 120 with `BUILD_NUMBER=129` and `130` respectively. Both private AArch64 builds passed application types, VPT, ABI, 14 entries and SHA-256. The first network-only script on 129 omitted Shaka's standalone network configuration. It stopped before sending a media request. The corrected build configured the pinned engine's own defaults for HTTP, HTTPS and progress callbacks. Neither test package is a release candidate.

| Build | Local diagnostic SHA-256 |
| --- | --- |
| 129 | `8f6a42061879d6bdf554be957d4a3c35c936544c80d02dfd41a726e3e2530a5b` |
| 130 | `334a3b99825c178fc4ce3a351ea160425a4d9a978164cf2070e081bb7938f9e5` |

On 130, created a fresh Shaka networking engine for each of 12 rounds with no player, native media element or source buffers. Requested fragments 0–13 in order on the first local HLS origin at tier 10000. Waited 80 ms after the first five requests and 400 ms after each subsequent one. Recorded the allocation counters before and after transfer. Destroyed the engine, requested the native trim, waited 400 ms, collected JS and trimmed, then sampled 850 ms later. Waited 700 ms between rounds. Stayed in the foreground for this control. All 76 one-second observations had no media flags. All 168 requests completed, 18,653,173 bytes per round.

| Network-only main process, MiB | Round 1 | Round 6 | Round 12 |
| --- | ---: | ---: | ---: |
| PSS after transfer | 116.64 | 117.89 | 118.42 |
| PSS after cleanup | 107.07 | 107.10 | 107.29 |
| Matched secondary heaps after cleanup | 19.25 | 19.26 | 19.44 |
| Bytes in use after cleanup | 23.21 | 23.15 | 23.20 |
| Direct allocator mappings after cleanup | 2.29 | 2.29 | 2.29 |

Post-cleanup PSS briefly reached 109.21 and 109.26 MiB on rounds 8–9, then fell back to 107.25. The same transfer path created pressure during each round without reproducing the sustained rise on full player visits. It does not rule out interaction with concurrent requests or the media engine. All 36 internal checks read 32 threads. Among recorded minor fault increments in the transfer intervals, 49,337 of 49,948 were on one thread labeled for curl. These counters describe first touches and other soft page faults. They cannot establish which thread still owns a page.

The network-only profiles each exported zero incident files. The failed setup on 129 was excluded from all totals.

### What changed with the media bytes

Used diagnostic 130 on five fresh simulator profiles. Reproduced the [six Home visits](simulator.md#separate-downloads-from-the-first-media-writes) with the first full fragment held for 1.6 s. The tier and line labels stayed fixed at 10000 and 1. The media generator controlled the actual bitrates. The extra wait and diagnostics affect startup. Keep these return times out of product comparisons.

| 60 fps fMP4 input | First fragment, bytes | Fragment requests | External PSS, Home 1 → 6, MiB | Matched secondary PSS, return 1 → 6, MiB | Allocator in use, return 1 → 6, MiB |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1080p, 5.30 Mbps, 2 s | 1,322,910 | 92 | 130.26 → 145.06 | 28.39 → 42.68 | 25.45 → 26.64 |
| 720p, 5.31 Mbps, 2 s | 1,339,658 | 92 | 129.69 → 146.07 | 28.15 → 43.97 | 25.59 → 26.75 |
| 1080p, 1.36 Mbps, 2 s | 340,158 | 93 | 125.32 → 135.84 | 26.64 → 36.57 | 25.32 → 26.61 |
| Same low-rate media, padded to the high-rate lengths | 1,322,910 | 92 | 130.51 → 142.26 | 28.72 → 39.87 | 25.43 → 26.70 |
| Original 1080p video and audio remuxed, 4 s | 2,716,982 | 56 | 125.34 → 136.71 | 30.54 → 41.36 | 25.69 → 26.93 |

Verified all 92 padded fragment sizes, including 91,193,805 padding bytes of 122,668,203 bytes served. In each profile, exactly one large fragment had arrived at each hold. All 30 stage snapshots per profile matched the allocator extents. Each of the last five cycles had 32 arenas throughout. Background direct mappings stayed at 2.48 MiB. Across the five profiles, secondary heap PSS grew by 9.93–15.82 MiB against only 1.16–1.29 MiB of additional allocator bytes in use. Lower resolution at comparable bitrate did not prevent this. The lower-rate sample reduced activity, but the same remuxed high-rate input also had less retained growth than the original in a single profile. Individual trial differences include process variation. Keep the requested quality.

At the original 1080p rate, secondary heap PSS on plays 2–6 was 35.33 MiB at median before the request, 38.16 at the gate, 59.75 after 5.2 s of playback, 59.70 at Home and 37.82 before rendering again. On play 2, arena 26 grew after the gate. It held about 2,910 KiB in use during playback and 157 KiB on return, with 2,584 KiB still resident and 3,208 KiB of free space outside the size bins. Photos and chat were absent. Reducing download size, splitting appends and removing dormant features have not removed these residual pages.

The first-fragment interval accounted for 4,873 recorded minor faults across those six original-rate opens. Of these, 4,659 were on the curl thread. Over the next 5.2 s per play, threads with names containing `js`, `curl`, `input` and `demux` recorded 15,329, 13,448, 5,041 and 4,368 increments respectively. Threads with `js` in their names recorded 4,660 in the low-rate case and 5,298 with padding, while curl went from 3,324 to 12,472. The process had 62–65 threads at that playback checkpoint and 41–42 at the next active callback in the original-rate case. These [coarse labels and counters](simulator.md#separate-downloads-from-the-first-media-writes) cannot identify the original allocating function, match an arena to a thread or attribute this to live JS objects.

All five profiles passed 84/84 one-second media checks and 13/13 motion pairs each. The six automatic returns always kept the process. All final background readings had zero media flags. The timed Back assertion on 720p initially failed with no focused element. Three further reads without input found the first card. The four-second variant also initially returned an empty focus, followed by the expected card on retry. The other three returned focus immediately. There were no matching media or release warnings. Every SDK incident export was empty.

### Which cover cache was released

Used the same public route as in [the first cover comparison](#isolating-catalog-images) on separate AArch64 simulator guests, with the progressive grid from `ebe88fc`. Used private archives with per-image success counters, heap snapshots and a test-only selector. Kept the cover request size at 480 × 267. Preserved the 24 one-second observations, 18 seconds on Home, automatic return and Back. The initial observation period begins after the first two picture samples. No account or hardware.

For 131 and 132, ran the same AArch64 Docker command with the diagnostic number and included the image module's notices in the build. The initial build of 131 lacked the component's native alias under `npm ci --ignore-scripts`. Created only the library symlink described by that package in the temporary target directory. Application types, ABI, VPT, 16 entries and SHA-256 passed for both packages. Diagnostic hashes follow.

| Build | Amazon FastImage | AArch64 SHA-256 |
| --- | --- | --- |
| 131 | 3.0.12-rn-83.1 | `61d155c98ef1e9d00a3222a31a24c56bfafc34550b73acd6f268ff4138939292` |
| 132 | 4.0.2 | `b65cebe3b13fba6a317d76a4fb52d6a0c029edee02c5036170acd9469adcc8f7` |

**131 failed to launch** twice, including with the ordinary image branch selected. The second guest reported a SIGSEGV. The report referenced the image library and React Native 0.72 libraries. The app targets 0.83. Excluded this package and all its startup measurements.

On 132, compared the [image component and memory cache API](https://developer.amazon.com/docs/vega-api/2.0/react-native-fast-image-3-0-0) separately. In the clear cases, requested `clearMemoryCache()` 700 ms after player mount. No disk purge. The first full trace counted 18 loaded covers before playback. Later captures started after Popular and counted six Live and six search covers. All traces counted six more loads on returning to search. The four rooms selected fMP4 tier 10000. No overlays.

| 132 in run order | Direct MiB before media / before return render | Private dirty on return, MiB | Main PSS / USS at 15 s Home, MiB | Open / return, s |
| --- | ---: | ---: | ---: | ---: |
| FastImage with clear | 10.98 / 2.48 | 67.32 | 145.29 / 119.81 | 3.01 / 3.00 |
| Standard Image with FastImage clear | 11.14 / 11.50 | 74.86 | 152.85 / 127.19 | 3.26 / 2.25 |
| FastImage without clear | 11.14 / 11.50 | 74.31 | 144.89 / 121.14 | 2.76 / 2.25 |
| FastImage respecting HTTP cache headers with clear | 10.98 / 2.48 | 67.30 | 145.32 / 119.82 | 2.76 / 2.51 |

Both changes were needed in this comparison. Direct allocator mappings differed by 9.02 MiB on return. Total PSS showed more variation. For example the third guest's clean file category was about 7.4 MiB lower than the fourth's. The third had more private dirty memory despite lower PSS. These are short separate broadcasts, unsuitable for ranking return latency.

All four passed 24/24 flag samples and three motion checks per run. Home cleared media within 1.91 s. All returned in process, with no incident files or observed player warnings. On the fourth, went back from search and navigated down three times and up three times in Live. Four unique cards in the first column, in reverse order on the way back. Three extra cover loads on each of the first two moves and none on the remaining four.

### Does a later native image purge work by itself

Repeated the 132 schedule using only React Native Image on the `ebe88fc` grid. Built 134 with the same private C++ counters and UI-thread cache calls as 128. No FastImage library. Used the previous AArch64 Docker command with `BUILD_NUMBER=134`. VPT, ABI, application types and 14 entries passed. SHA-256 `8d0e33568d2db6cf2809fa81f2ee617d2ec0b3bf8a95b96a1cb8763f84e73088`. Number 133 was reserved for a source-only experiment and never built.

| Native memory clear after mount | Direct allocator KiB immediately before / after call | Direct MiB before play / before return render | Private dirty on return, MiB | PSS / USS at 15 s Home, MiB |
| --- | ---: | ---: | ---: | ---: |
| 700 ms | 11,104 / 11,104 | 10.49 / 10.84 | 74.08 | 151.04 / 125.52 |
| 4,600 ms | 20,544 / 20,544 | 10.49 / 10.84 | 74.95 | 152.31 / 126.56 |
| No clear | No call | 10.49 / 10.84 | 74.30 | 146.44 / 121.39 |

The UI task ran both times. Neither call changed the directly mapped byte count or reduced private dirty memory below 74 MiB. The no-clear control had fewer file pages. It had two failed cover callbacks through Back and a third when switching lists. All three runs selected fMP4 tier 10000 with overlays off, passed 24/24 full polls and three motion checks each, cleared the flags within 1.91 s and returned automatically within 2.51 s. The first timed focus reads after Back were empty. In each case a repeat without input found the first search card. On the control the next six vertical moves visited all four rows in order and retraced them. Three more covers loaded on each of the first two downward moves, with no reloads on the way up. No filtered player warnings or incident files. Keep the native calls out of the application.

### Releasing decoded covers in the app

Committed the cover path as `d36551e`. Use the web cache policy and preserve the original image size. [Clearing the cache with the matching view](#which-cover-cache-was-released) recovered a measurable part of the anonymous footprint. [Delayed UI toolkit calls alone](#does-a-later-native-image-purge-work-by-itself) did not. The player effect cancels on quick Back. Handle memory warnings and the hidden tree too. Catch both a missing native call and a rejected promise. No new disk cache management. The diagnostic selector and native probes are absent.

Pinned the working package. Its transitive `react-native-tscodegen-types` 0.66.0 package is deprecated and declares React Native 0.60. A trial lock added 520 package entries. Scoped the override to that type package so it resolves to the existing 0.83.0. The resulting lock adds two entries and changes no existing package versions. The production view requires the existing React Native module. Recheck on an image package upgrade.

On macOS with Node 24.24.0 and npm 11.21.3, the four focused tests failed before implementation and passed afterward. Ran `npm run typecheck`, `npm run format:check`, `npm test`, `npm run test:client` and `npm run test:soak`. All 151 tests passed (13 + 105 + 33), none skipped. The application type check passed with the 44 known vendor diagnostics.

Validated an unpacked 132 against the new native library checks using a private copy of its notices. Separate negative controls rejected a wrong view alias, missing view, missing cache module, missing BiliMemory and wrong image library ELF class. Still require both clean target builds and playback on the uninstrumented AArch64 package.

### Trimming before media detach

Compared two fresh profiles of diagnostic 124 with the [same repeated returns](simulator.md#repeated-home-during-the-same-live-session) as on 120. Both used the full fragment path and the original HLS settings. The second requested an extra `malloc_trim(0)` just before `releaseForBackground()` in the Home callback. The existing post-release passes ran in both. This targets the time at which free space is available to the allocator.

The control had 312/312 complete media samples, 30/30 motion pairs and 12 automatic returns. Median return took 0.587 s and the slowest took 0.636 s. The 69 foreground samples gave median / P95 / peak PSS of 159.11 / 171.92 / 176.97 MiB. Ten-second Home PSS in order was 133.23, 134.59, 139.20, 139.32, 140.38, 141.32, 141.82, 142.20, 141.99, 143.29, 146.31 and 146.61 MiB. Nine met the target. Secondary heap PSS grew from 31.59 to 43.80 MiB, private dirty from 56.30 to 69.87 and allocator bytes in use from 25.50 to 28.10 MiB. All 12 map comparisons matched. Back restored focus and cleared media. No matching incident files.

**The extra trim run failed on return 7.** All 252 earlier media checks and 19 picture pairs passed. Home PSS was 135.08, 136.64, 139.99, 142.27, 145.98, 144.96 and 147.66 MiB. The first seven control readings had a maximum of 141.82 MiB. The extra pass showed no early saving. Its seven internal snapshots matched all heaps. Secondary heap PSS grew from 33.66 to 45.62 MiB. In-use bytes went from 25.51 to 26.99 MiB.

On the failed return, 74 of 75 polls through 18.57 s had only the media session flag. No audio or video flag returned during the subsequent spot checks. Further readings showed 64 fragment requests and 62 playlist requests on the same line, a clock that sometimes advanced in jumps and 9–10 s of buffered media. Repeated samples of the frame region were often unchanged. There was no SDK incident or matching filtered error. Closed the controls and returned to the first card. Reopened the same fixture in the same process. After one partial reading, 19/19 full readings and 17/17 changing picture pairs. All three incident exports were empty. This cannot establish causality or identify a failing subsystem. Exclude this extra trim. Look for a recurrence with ordinary cleanup.

The guest had no installed Simpleperf. The [SDK profiler](https://developer.amazon.com/docs/vega/2.0/simpleperf-performance-profiling) target bundled in this SDK was ARM32 and required an interpreter absent from this AArch64 simulator. No profiler sideload or system changes. Use numeric probes inside the application on generated content.

### The synchronous MSE call

Built private diagnostic 135 from 130, adding snapshots around the actual W3C Media `SourceBuffer.appendBuffer` call. Same AArch64 build command with `BUILD_NUMBER=135`. Application types, VPT, ABI, 14 entries and SHA-256 passed. Diagnostic hash `8f514ca383bf71e7f85d74f04f684caa6e9744608f92c9db0188fbbdc15b929e`.

Used the original 1080p60 fixture and the 1.6 s hold from 130. Logged a pair of immediately consecutive native readings before each append and a third after it. Read [minor faults in the process and calling thread](https://man7.org/linux/man-pages/man2/getrusage.2.html), native allocator totals and a monotonic clock. Held the three mapping snapshots of the first large append until the last read was complete.

Across six Home visits and the final confirmation play, all 84 one-second observations were full and all 13 picture pairs changed. Home cleared all flags within 1.98 s. PSS at ten seconds rose from 128.72 to 141.28 MiB. On return, matched secondary heap PSS rose from 27.85 to 39.87 MiB, private dirty from 52.45 to 65.00 and allocator bytes in use from 25.54 to 26.71 MiB. All six return snapshots were complete. Back restored the card. No filtered errors or incident files.

Of 78 captured calls, seven were 1,373-byte initialization writes and 71 were large writes totaling 94,393,439 bytes. The large calls had median size 1,330,417 bytes. In the immediate control interval, median in-use plus direct allocator growth was zero and no minor faults were observed. Across the calls the corresponding median change was +1,377 KiB. The process recorded 3,147 minor faults, including 1,128 on the calling thread. Its median was zero faults per call. Resident pages can be reused.

On each of seven opens the first large append was 1,280,252 bytes. The original response held by the filter was 1,322,910 bytes. These are different fragments. Private dirty increases between the last pre-call and first post-call mapping reads were 1,292, 3,748, 3,744, 3,740, 3,072, 3,680 and 5,116 KiB. The corresponding changes between consecutive pre-call reads ranged from 0 to 44 KiB. Other threads were running, and mapping reads cover a wider interval than the immediate call. These changes locate activity during the write. They cannot determine the number of copies. All seven immediate post-call snapshots had incomplete per-arena details in the output burst. Excluded those details. Repeat with compact output and stable mapping labels to relate transient growth to the next return.

### Shorter live buffering and ordinary release

Used private AArch64 build 136 from `d36551e`. Added the six generated rooms, return snapshots and numeric playback clock and frame checks. The two builds before the cover change used a different app image path. The synthetic rooms have no pictures. Use the public catalog route to measure the effect of releasing covers. Ran `docker compose run --build --rm -T -e BUILD_NUMBER=136 -e VEGA_TARGET=aarch64 build sh docker/build.sh`. Application types, VPT, ABI, view alias, module registrations, notices, 16 entries and SHA-256 passed. Local diagnostic digest `c585c70879b129a9b086b16b289b8e48b33a866f6a8b31f1772142ec07b7406d`.

Repeated the [12 Home visits](simulator.md#repeated-home-during-the-same-live-session) on two fresh guests. Both used fMP4 at quality 10000 with the same one-fragment lookahead, initial rebuffer goal and Home sequence. Changed only the forward and behind goals in seconds. No manual recovery. Both completed 312/312 full checks, 30/30 changing picture pairs and 12 automatic returns. Each recorded 404 one-second samples from the app's clock monitor over 13 players. All had future data, none were paused, seeking or reporting buffering. The frame counter never remained flat for two consecutive increments within the same player. Every final observed drop count was zero. This cannot measure the TV display rate. Neither run reproduced the earlier failed seventh return.

| Diagnostic 136 | Original 8 s / 4 s | Shorter 5 s / 2 s |
| --- | ---: | ---: |
| Requests for media / playlists / initialization | 247 / 209 / 13 | 247 / 209 / 13 |
| Foreground PSS, median / P95 / peak MiB | 162.05 / 176.48 / 180.31 | 159.95 / 185.61 / 188.69 |
| Home PSS at 10 s, first / median / last MiB | 132.32 / 142.64 / 154.92 | 132.48 / 151.05 / 160.58 |
| Home USS at 10 s, first / median / last MiB | 104.45 / 114.78 / 127.06 | 104.19 / 122.76 / 132.29 |
| Home PSS within 150 MB | 6/12 | 3/12 |
| Matched secondary heap PSS on returns 1 / 12, MiB | 30.57 / 51.85 | 29.82 / 56.57 |
| Allocator bytes in use on returns 1 / 12, MiB | 25.54 / 28.06 | 25.51 / 28.12 |
| Return time, median / maximum s | 0.572 / 0.846 | 0.585 / 0.829 |

All 24 return snapshots matched allocator extents. No swap or DRM allocation reported in these samples. Media flags cleared by 1.98 s. Back restored the original card after a repeat focus query on the first run and immediately on the second. No matching player errors or incident files. The shorter configuration showed no useful saving. Retain the original controls. Separate process runs vary, especially after many exits.

### Which mappings survived the first write

Repeated [the synchronous write experiment](#the-synchronous-mse-call) using diagnostic 137 from 135. Same AArch64 Docker command with `BUILD_NUMBER=137`. Application types, ABI, VPT, 14 entries and SHA-256 passed. Digest `f2db8f83a47bce44eeceef9d91583856e8c51af6b04717295e5eff37037733f7`. Used [compact numeric records and stable per-process mapping ordinals](simulator.md#relate-retained-pages-to-the-first-sourcebuffer-write). Kept the raw addresses inside the app.

Recorded 85 snapshots in all, with all aggregate rows available. On the very first and final confirmation plays the allocator and map extents immediately after the large append differed. Excluded both plays from interval comparisons. All five intervening plays had complete matches at every stage. The first large write was 1,280,252 bytes each time. The following entries are medians of paired changes across plays 2–6. The intervals include concurrent work. Do not add medians to predict an individual visit.

| Stage, KiB | PSS change | Matched secondary heap change | Allocator bytes in use change |
| --- | ---: | ---: | ---: |
| First request to response hold | +3,495 | +3,468 | +2,125 |
| Hold to first pre-write reading | +3,965 | +3,860 | +4,068 |
| Two consecutive pre-write readings | +2 | 0 | 0 |
| Across the first large append | +3,099 | +3,080 | +1,316 |
| End of call to updateend | +108 | +108 | +119 |
| Updateend to playback sample at 5.2 seconds after the hold | +14,176 | +13,716 | +15,065 |
| Playback sample to Home | −492 | −504 | −2,893 |
| Home to clearing the surface, pausing and detaching | −7,704 | −7,428 | −11,398 |
| Through synchronous deinitialization | +20 | +92 | −2 |
| Through first trim | −8,240 | −8,240 | +1 |
| Through adapter cleanup, collection and next trim | −6,968 | −6,964 | −8,393 |
| Through the next pre-render sample | −123 | +32 | −190 |

The first write usually expanded the same mapping by 2,312 KiB. On the five returns its PSS differed from the preceding return by −8, +24, +4, +16 and 0 KiB. To locate larger changes, compare each secondary mapping to its own size at the previous return. Nine increases exceeded 320 KiB. Eight first crossed that threshold between the initial updateend and the playback sample. Those increases totaled 12,188 KiB. The remaining 448 KiB first appeared during detach. Reductions elsewhere offset some growth, including a net decline on play 4. The sum of positive changes is not the net result.

On play 6, one mapping went from 92 KiB at the preceding return to 84 before and after the append, 3,484 during playback, 2,564 after detach and 2,556 on return. At return, the only matching allocator extent had about 33 KiB in use with 53 KiB in size bins and 3,398 KiB in remaining free space. This supports retained pages in mostly free native heaps. It does not identify which call allocated the pages.

All 84/84 playback checks and 13/13 motion checks passed. Six returns kept the process. Ten-second Home PSS was 130.16, 133.51, 137.07, 136.66, 139.93 and 143.18 MiB. Flags cleared in at most 1.98 s. Back restored the card and the SDK incident export was empty. Probes and the deliberate hold affect timing. Exclude these response times from product comparisons.

### One more trim during steady playback

In a third 136 profile, requested the existing C++ trim just once at the sixth one-second tick of each player. Kept the original 8 s / 4 s goals. All 13 requests reported success and took at most 1 ms on the JavaScript wall clock. The 312 full checks and 30 picture pairs passed. The clock monitor recorded 403 readings, no repeated flat frame interval and no observed drops. Median / slowest return times were 0.60 / 0.64 s. Flags cleared by 1.98 s and Back restored focus. The incident export was empty.

The first Home PSS of 127.35 MiB looked promising against 132.32 on the ordinary profile. However, at the first pre-render sample this process had 80.95 MiB in the file-backed categories versus 86.09 MiB in the control, while private dirty was 55.32 versus 55.16 MiB. Home median / last / maximum PSS was 142.92 / 144.96 / 145.40 MiB. Only six of 12 samples met the target, the same count as the control. Median matched secondary PSS was 45.58 versus 40.35 MiB. The lower maximum in one guest does not establish repeatable savings. Keep all three experimental settings out of the app.

### Early playback with and without audio

For 139, instrumented the 137 archive around delivery of metadata, the first playing event and seven points after the initial large write's updateend. Used `BUILD_NUMBER=139` with the same AArch64 Docker command. VPT, ABI, application types, 14 entries and SHA-256 passed. Digest `105be6635c3412fafe5eaffbd6a0fff812fda7646009f2ba42f45dc6cbd7e5e7`. Number 138 was unused.

Ran the same six-visit comparison on two fresh simulator guests. Used FFmpeg to remux the generated 1080p60 fixture into two-second fMP4 segments with video only. For the first 44 seconds, `ffmpeg -i base.m3u8 -t 44 -map 0:v:0 -an -c copy -f hash -hash SHA256 -` gave the same video payload digest in both profiles, `d7db3339c8ce71f7253526c51a2283836303a272add707371065d5762680f003`. Kept the 1.6 s hold and the same route. Only the diagnostic omitted audio.

| 139 metric | Audio and video | Video only |
| --- | ---: | ---: |
| Matched mapping and arena snapshots | 143/148 | 145/148 |
| Expected flags | 84/84 with three | 84/84 with two |
| Changed picture pairs | 13/13 | 13/13 |
| Foreground PSS, median / P95 / peak MiB | 160.56 / 167.65 / 168.43 | 151.17 / 165.69 / 166.02 |
| External ten-second Home PSS, first / sixth MiB | 130.02 / 141.23 | 124.73 / 138.20 |
| External ten-second Home USS, first / sixth MiB | 101.67 / 112.88 | 99.15 / 112.60 |
| Private dirty on returns 1 / 6, MiB | 53.02 / 64.19 | 52.88 / 66.34 |
| Matched secondary heap PSS on returns 1 / 6, MiB | 28.12 / 38.61 | 29.82 / 42.76 |
| Allocator bytes in use on returns 1 / 6, MiB | 25.52 / 26.72 | 24.77 / 25.85 |

All twelve return readings matched. Excluded unmatched early reads from per-heap comparisons. Verified video and media ownership without the audio flag on all seven video-only opens. Both profiles retained the process, restored the expected card on Back and exported no incident files. These observations rule out a requirement for an audio track to reproduce the growth.

The first timed sample after updateend was requested at 48 ms. The actual completed reads on plays 2–6 were 108–208 ms later with both tracks and 61–148 ms later with video alone. All preceded the observed playing callback. Median secondary heap PSS went from 44.78 to 51.52 MiB over that interval on the first profile and from 44.27 to 50.90 MiB on the second. Relative to the prior return, five mapping increases over 320 KiB on each profile first crossed that threshold at this timed sample. Together those five increases contributed 6,036 and 6,664 KiB of positive changes on return, respectively.

There were other paths. For instance, on play 2 with both tracks, one mapping grew 2,600 KiB during the first download and was still 1,508 KiB larger on return. A curl thread recorded 650 minor faults over that download interval. On play 3 the two largest increases during the synchronous write were 1,308 and 2,288 KiB. Threads with names containing `js` and `demux` recorded 332 and 580 faults. The early playback interval also had activity on threads with `input` in their names. Concurrent work, asynchronous callbacks and extent reuse prevent exact attribution of pages to a thread. The repeated growth coincides with the combined playback pipeline. Keep network-only, image and overlay controls separate.

### Delaying the mask shape table

In private 126, moved resolution of seven SVG components from module scope into the valid mask path. Same synthetic source, native counters and AArch64 build command as 120 with `BUILD_NUMBER=126`. Application types, ABI, VPT, 14 entries and SHA-256 passed. Digest `06124bfcbcbb603ef7da8ef17cb2e44b3f3eb8ba561d45361c541d47f56bd03b`.

Used the production Babel configuration and Metro inline-require transform in an isolated Node harness. Before the first mask, SVG export reads fell from seven to zero. The ordinary, valid vector and malformed mask fallback cases passed on both versions. The two guards avoided eager XML parsing in both cases.

The 12-visit synthetic run on 126 passed 312/312 full checks, 30/30 motion pairs and all automatic returns. Median / maximum return times were 0.58 / 0.83 s. Flags cleared by 1.98 s. Back restored the card. No matching warnings or incident files. Home PSS rose from 126.92 to 147.61 MiB and eight readings met the target. The first return's read-only file category was 6.43 MiB lower than in 120, but its private dirty total was 56.52 versus 55.53 MiB. At the last visit those private dirty totals were 77.20 versus 71.54 MiB. Across the 12 visits the matched secondary footprint of 126 rose by 19.26 MiB. No demonstrated saving in retained anonymous pages. Keep ordinary mask loading, chat and danmaku in the product.

### Local package candidate checks

Ran `sh docker/check.sh` after the image change with application sources at `d36551e`. Locked installation, strict application types, format and 13 + 105 + 33 tests passed in Docker, zero skips. The same 44 vendor diagnostics and the previously noted deprecated type package were present. The release source contains the progressive grid and decoded cover cleanup. The experimental probes, changed stream settings and extra allocator passes are confined to the private tests.

### Resident pages in free blocks

Reanalyzed 34 retained numeric snapshots with the [offline matched-extent calculation](simulator.md#estimating-resident-free-space). Each had 31 matched secondary heaps. The same total PSS and private dirty size were present in each included mapping. Excluded one additional distinct extent on each of the six audio-and-video returns on 139. All arena current sizes summed to the corresponding allocator totals. Across all 32 arenas, the in-use estimates from the XML exceeded the earlier `mallinfo2` observation by 31 to 89 KiB. The probe allocates its own stream and the observations are sequential.

| Before rendering again | Visits | Matched secondary PSS (MiB) | Secondary in use (MiB) | Estimated minimum PSS overlapping free space (MiB) |
| --- | --- | --- | --- | --- |
| [120 generated stream](#where-the-retained-pages-appeared) | 1 / 6 / 12 | 30.89 / 42.67 / 45.57 | 21.97 / 22.53 / 23.03 | 8.84 / 20.03 / 21.11 |
| [127 public live after 30 minutes](#half-an-hour-without-live-overlays) | 1 / 2 / 3 | 42.79 / 45.66 / 46.07 | 30.05 / 30.17 / 30.12 | 12.49 / 14.24 / 14.96 |
| [137 first-write series](#which-mappings-survived-the-first-write) | 1 / 6 | 29.22 / 41.65 | 22.14 / 22.61 | 7.08 / 19.18 |
| [139 with AAC](#early-playback-with-and-without-audio) | 1 / 6 | 28.12 / 38.61 | 21.72 / 22.18 | 6.51 / 15.40 |
| [139 video only](#early-playback-with-and-without-audio) | 1 / 6 | 29.82 / 42.76 | 21.37 / 21.74 | 8.64 / 20.63 |

The public profile also had one on-demand return, included only in the helper checks. Treat the last column as an estimate conditional on the matched snapshots. Differences between two lower estimates cannot quantify the actual increase. The estimates indicate a substantial share of private pages remains in free blocks even after the app requests cleanup. They cannot distinguish page fragmentation from the allocator retaining completely empty pages. Never advise the kernel to discard these ranges based on aggregate sizes.

Ran `node --test --test-name-pattern='secondary|nonresident' tools/memory.test.cjs`. Three tests failed before implementing the host helper and passed afterward. Cross-checked against an independent Python calculation using the 34 snapshots in their original order and two separate shuffles of each pair of lists. All 102 comparisons agreed, including the estimated overlap and the matched PSS. The [synthetic example](simulator.md#estimating-resident-free-space) returned 768 KiB. This analysis code runs on the host. The native counters remain outside the client.

## Local build 140

Built 1.0.1 build 140 from a clean archive of `a0530d76f4ecc4834e745abac48a503f441df4c8` on `perf/background-memory` using Vega SDK 2.0.15159. The last application change was `d36551e0443cfb8ce6d05c261e6816e94e3d7df4`. [The offline analysis helper](#resident-pages-in-free-blocks) was committed separately at `8e707ad` and does not enter the app. The candidate includes the progressive grid and decoded image cleanup. The published [build 90](#delivery-verification--101-build-90) is unchanged.

```sh
docker compose run --build --rm -T -e BUILD_NUMBER=140 -e VEGA_TARGET=aarch64 build sh docker/build.sh
docker compose run --build --rm -T -e BUILD_NUMBER=140 build sh docker/build.sh
(cd dist && shasum -a 256 -c bilibili-vega-1.0.1-140-*.sha256)
```

| File in the ignored local `dist/` directory | Bytes | SHA-256 |
| --- | ---: | --- |
| `bilibili-vega-1.0.1-140-aarch64.vpkg` | 2,336,116 | `8bccb0f74c4ca87244a9fefa697b1563de514c0d279d39e7a4425d5942531394` |
| `bilibili-vega-1.0.1-140-armv7.vpkg` | 2,300,516 | `17d18e41c3d9d4a1dab18914c9550c820fb11c9a1cd400aa49ea633d1ba717b8` |

Both builds passed application types, VPT third-party validation, Hermes and ELF identification, FastImage registration and alias checks, notices, all 16 manifest digest entries and external SHA-256 verification. Relative to [117](#local-build-117), the packages grew by 294,329 and 299,468 bytes, respectively. Repeated validation and unpacking on the host. Checked each target's relative FastImage link against the real library in the same directory. Scanned the unpacked content for diagnostic methods, fixture strings, loopback test routes and build paths. A positive control on private 130 identified the probes. Both 140 packages were clear of the checked markers. Copied only these two packages and their sidecars to the local output directory and checked byte equality with the builds. ARMv7 was built and inspected only.

### Build 140 interrupted public live session

Installed the verified AArch64 package on an empty Apple Silicon simulator profile. No account. Opened Popular, Live, Search, then the first CS2 result. The first of two consecutive complete readings at 250 ms intervals came 3.751 s after OK. The picture changed. The quality menu reported Auto, 10000, line 1 of 2. No live overlays. It reported the same setting on two later checks, around seconds 613 and 1601. These are discrete observations. An attempted menu check at 20 minutes did not run.

**Failed continuous playback.** Sampled every second for 1,800 seconds including recovery and time on the error screen. At seconds 445–480 the player had 36 incomplete readings, including 29 without media flags. A fallback was logged. It recovered without input. All 719 checks from seconds 481 through 1199 were full. The three media flags then disappeared again at seconds 1223–1247. Playback briefly returned. At 1259–1581 all three flags were absent. The app remained in the foreground, displayed a timeout and focused Retry. That interval includes the time waiting for user input. It cannot be treated as automatic retry time.

A second filtered observer, active from about minute ten, counted initialization, playing and numeric clock events. Two attempts near seconds 1222 and 1236 each reached native initialization within 1.1 s. The clock ran from 2 to 10 s on the latter player. A new initialization began around second 1259 without an observed completion before the next attempt 16 s later. That next attempt reached native initialization, with no observed playing event. The counters cannot distinguish teardown delays, media startup and network conditions. No numeric cause was recovered for the earlier fallback.

Pressed OK once on the verified Retry control just after sample 1578. Full flags returned after approximately 3.4 s and the clock advanced. The remaining 218 one-second checks were full. Of all 1,800 checks, **1,364 were full, 59 partial and 377 empty**. Of 30 picture pairs, 23 changed. The 360 five-second samples, including the idle timeout, gave main PSS of 177.21 / 183.36 / 184.44 MiB and USS of 151.85 / 158.00 / 159.09 MiB at median / P95 / peak. The first 20 minutes alone gave 178.19 / 183.58 / 184.44 MiB PSS. Main swap PSS and DRM were zero. The guest's cumulative full memory pressure reading held at 411 µs at three checks around minutes 6, 16 and 27. The test does not establish a memory-related cause.

| Home visit after this window | First background with zero flags (s) | PSS at 10 s (MiB) | PSS / USS at 58 s (MiB) | Launch to full flags (s) |
| --- | ---: | ---: | ---: | ---: |
| 1 | 1.905 | 156.95 | 156.92 / 131.62 | 3.255 |
| 2 | 1.901 | 156.80 | 156.76 / 131.46 | 3.753 |
| 3 | 0.855 | 156.05 | 156.03 / 130.73 | 2.753 |

All three visits exceeded the target. All returned automatically in the original process. All 32 follow-up polls were complete, and all six return picture pairs differed. One difference was small. The third return's clock advanced from 5 to 20 s. Ten seconds after Back the first result was focused with no media flags and 164.57 MiB PSS. No observed cover cleanup, media release or audio sink warning.

### Build 140 navigation and on-demand playback

Continued in the same process after the interrupted session. On the Live page, three Down and three Up presses visited four distinct first-column cards and retraced them in order. From dispatch to observing the matching card took 519–686 ms including an intentional 200 ms wait, polling and automation overhead. On Popular, the three Right, Down, Left, Up circuits reached all 12 expected cards. Median / maximum were 331 / 343 ms with no initial delay. These figures do not measure frame time or TV input latency.

Opened `ep32374` through guest search and verified DASH in the controls. All 60 one-second polls were complete, with a changing picture. The 12 five-second readings gave PSS of 182.35 / 183.28 / 183.28 MiB at median / P95 / peak. After Home, flags cleared by 1.91 s. At 58 s the main process used 167.25 MiB PSS and 141.73 MiB USS. This includes the prior live and library activity.

Returning showed a focused confirmation control with zero media flags. OK to complete flags took 3.006 s. The first picture pair changed. The later comparison around position 89 s was unchanged, consistent with the [earlier still-scene control](#isolating-catalog-images). The native clock went from 74 to 100 s, all 20 additional checks were full, and Back restored the first Popular card with zero flags. The incident export succeeded with no files. Shut down that guest.

### Other build 140 public broadcasts

Repeated the same visit on two new empty simulator profiles. Selected the second and third CS2 results, respectively. Both initial checks showed Auto, 10000, line 1 of 2. Checked the player state on each interruption. Do not count time spent at a terminal error as playback.

- The second card opened in 3.755 s. The first 135 observations had all three media flags, followed by one partial observation and zero flags. All three picture pairs during playback changed. The app reported that the room was offline. Stopped the schedule. Back returned to the second card. No incident files.
- The third card opened in 3.004 s. The first 231 observations were full. All four picture pairs changed. Seven partial observations preceded an interval with zero flags. Three initialization attempts during the interruption reached the native initialized state in 0.5–0.7 s each. None produced a subsequent observed playing event before timeout. Verified the timeout message and focused Retry button. Stopped the failed window. One OK restored all flags in 3.255 s, with a changing picture and 120/120 complete checks over the following two minutes.
- Started a separate 30-minute schedule in that same player. The first 903 readings were full, all 15 complete picture comparisons changed. The 181 five-second samples during that period gave main PSS of 173.14 / 176.25 / 177.23 MiB and USS of 147.82 / 150.94 / 151.92 MiB at median / P95 / peak. The clock read 12:40 at the next quality check, still Auto at 10000 on line 1 of 2. The flags cleared at second 903. The client reported the room was offline. Stopped this schedule too. At both ten and fifteen seconds on Home from the offline screen, PSS was 154.33 MiB and USS 129.05 MiB. No incident files.

During the last window, an independent guest HEAD request to the live API host root received its normal HTTP 404 response during playback and at four points after the offline transition. The local fixture returned HTTP 200 each time. This checks basic reachability only. It does not test the specific media servers, confirm the underlying room status independently or explain the earlier timeouts. No credentials, room titles, response bodies or stream addresses recorded. Keep these incomplete broadcasts separate from the repeatable local stream.

### Reproducible rolling HLS control

Added `node tools/simulator-media.cjs --rolling` to the [host-only simulator harness](simulator.md#repeating-a-live-memory-test). No runtime dependencies or product changes. Two new tests failed before the implementation, then passed. Reran the four focused rolling, existing route and cast sender tests. The two profiles share the playlist clock. A reset arms the next playlist GET on either line. This avoids starting the clock while preparing the catalog.

The private benchmark server reset its clock immediately before each cast and used the same two-second step and eight-entry window. It used the repository's sender and generated 1,148 fragments. Compared the new planner against every supported window in that existing fixture at the same elapsed times. All 4,560 variants across the two lines and two quality labels agreed. This verifies playlist contents. It does not imply identical HTTP timing. The two quality labels point at the same underlying generated video.

After stopping the first comparison guest, ran the new CLI and FFmpeg in a dedicated temporary directory. Confirmed both loopback origins, no clock start on HEAD, matching GETs, clock advance, reset, init file, a 500-byte range across lines and rejection of unsupported paths and methods. Both base playlists had SHA-256 `0cf2400caace76368fc78e256b0fbd92f0d58a671d5923d451859b03febd27e4`. Exiting via closed stdin removed the generated files. The private fixture's concatenated init file and fragments 0–20 gave `7c8ebf163508b2afa2ec7b32f03178cfdb015ad0f4078758e753be736f363d11`. Only generated test media was served.

### Build 140 and 117 matched casts

Followed the [same catalog and generated stream protocol](simulator.md#comparing-cover-cleanup-in-unmodified-packages). Fresh AArch64 simulator profiles, verified packages, no instrumentation in either app. Order was [117](#local-build-117), [140](#local-build-140), 140, 117. The three visits on each guest shared a process. Matched by visit number within each pair of profiles. The media was fixed. Public catalog thumbnails can change between visits. All guests reported six Popular cards, nine Live cards within the sampled automation tree and six results at search. This is a count of card positions in the tree, independent of the number of decoded images.

| Build in run order | First idle PSS / USS (MiB) | Home PSS at 15 s, visits 1 / 2 / 3 (MiB) | First background poll with zero flags (s) |
| --- | --- | --- | --- |
| 117 | 116.77 / 95.68 | 154.19 / 161.75 / 159.27 | 0.852 / 0.410 / 0.402 |
| 140 | 115.56 / 94.53 | 142.66 / 148.86 / 149.58 | 1.907 / 1.907 / 1.908 |
| 140 | 116.41 / 94.93 | 143.92 / 150.22 / 156.06 | 0.853 / 1.909 / 1.903 |
| 117 | 114.62 / 95.93 | 146.93 / 156.77 / 159.16 | 1.905 / 1.906 / 0.403 |

All 12 casts advanced from 13–14 s to 31–32 s between the two sender reads. Each played 25 seconds from dispatch. Each origin had 12 playlist requests, one initialization and 15 media requests through the last poll. Across all runs, 264/264 one-second checks from second 3 through 24 had all three flags. All 24 picture pairs changed. All returns kept the process and restored the same card with no media and an empty receiver. Main swap PSS and DRM remained zero. All four incident exports were empty. No observed cover cleanup, media or release warnings.

The first two result columns below are medians across six visits on each build. The difference column is the median of the six paired differences, 140 minus 117.

| Measure (MiB) | 117 | 140 | Paired difference | Lower on 140 |
| --- | ---: | ---: | ---: | ---: |
| Within-visit median playback PSS | 179.73 | 174.56 | −5.40 | 5/6 |
| Last playback PSS | 180.73 | 175.57 | −4.92 | 5/6 |
| Home PSS at 10 s | 157.96 | 149.22 | −8.12 | 6/6 |
| Home PSS at 15 s | 157.97 | 149.22 | −8.12 | 6/6 |
| Home USS at 15 s | 133.23 | 123.61 | −9.12 | 6/6 |
| Library PSS on return | 159.33 | 152.33 | −5.90 | 6/6 |

The 15-second savings ranged from 3.01 to 12.89 MiB. Only the first visit on the first 140 guest met the 143.05 MiB comparison target. A lower PSS also did not guarantee earlier release. On 140, five of six visits first showed background with no flags around 1.9 s, compared with two of six on 117. No visit required a cold start. The intervals include the guest's resource reporting delay. Keep the elapsed checks alongside memory and repeat before concluding that release latency changed.

### Build 140 and 117 sustained HLS

On the first two guests above, after the short visits, used the same generated rolling 1080p60 fMP4 video and AAC with the clock reset. One 30-minute run per build. For each, all **1,800/1,800** one-second checks were full, 30/30 picture pairs differed and all seven sender reads showed playing. The sender advanced from 13 s to 1,813 s on both. Each run requested 905 media fragments and one initialization. The playlist was requested 902 times on 117 and 903 times on 140. No operator recovery. Main swap PSS and DRM were zero. No repeated measurements of TV frame rate, audio output or sync.

| Measure | 117 | 140 |
| --- | ---: | ---: |
| PSS before long cast (MiB) | 160.63 | 152.75 |
| Playback PSS median / P95 / peak (MiB), 360 samples | 193.52 / 193.74 / 193.75 | 181.52 / 184.02 / 184.97 |
| Playback USS median / P95 / peak (MiB) | 167.86 / 168.09 / 168.09 | 155.90 / 158.41 / 159.36 |
| First / final five-minute PSS median (MiB) | 192.28 / 193.74 | 180.18 / 181.69 |
| First background with zero flags (s) | 0.403 | 1.908 |
| PSS at 10 s / 58 s on Home (MiB) | 164.86 / 164.84 | 154.37 / 154.35 |
| USS at 58 s on Home (MiB) | 139.20 | 128.76 |
| PSS on Home at 58 s in decimal MB | 172.85 | 161.85 |
| PSS when back on the same card (MiB) | 165.93 | 157.22 |

The newer build used 10.49 MiB less PSS at 58 seconds, about 11.00 MB. It **still exceeded 150 MB by 11.85 MB**. The two processes already differed by 7.88 MiB before the sustained cast. From that pre-cast state to the 58-second reading, the increases were 4.21 and 1.61 MiB, respectively. Both returned to the original card with no transport state. These measurements support lower retained memory in this workload. They cannot establish a universal saving, remove the risk of termination, or explain the separate public room timeouts.

### Build 140 completed public live session

A fourth empty AArch64 profile used the live search for `24h` to reduce the chance of the broadcast ending. The automation driver did not populate the Chinese term `24小时`, including with a UTF-8 request. The field still contained its empty placeholder. The ASCII query worked. This tests automation input, with no conclusion about a physical TV keyboard. Chose the second result and verified Auto, 250, line 1 of 2. Left both overlays off. The initial full reading took 3.004 s. No manual recovery or changes to the quality setting.

**30 minutes completed.** All 1,800 one-second checks had all three media flags. All 30 central picture pairs changed. Four quality menu observations reported the same selection. The player clock read 0:13 before the window, 10:37 near sample 619, 20:37 near 1220 and 29:39 near 1762. Main PSS over 360 five-second readings was 174.28 / 175.70 / 175.94 MiB at median / P95 / peak. USS was 148.49 / 149.91 / 150.15 MiB. Swap PSS and DRM were zero. The checks cannot establish uninterrupted sound or individual frame delivery. Different rooms and an initial tier of 250 make this a separate workload from the [earlier interrupted session](#build-140-interrupted-public-live-session).

| One-minute Home visit | First background with zero flags (s) | PSS at 10 s (MiB) | PSS / USS at 58 s (MiB) | PSS at 58 s (MB) | Automatic return (s) |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1 | 1.900 | 149.88 | 149.86 / 124.11 | 157.14 | 2.002 |
| 2 | 0.856 | 152.33 | 152.30 / 126.56 | 159.70 | 1.760 |
| 3 | 0.410 | 153.39 | 153.37 / 127.62 | 160.82 | 2.260 |

All three returns kept the same process. Timing starts at launch dispatch and ends at the start of the first complete poll of two, 250 ms apart. All 32 follow-up checks were full and all six return picture pairs changed. The first visit was below 150 MiB but above 150 MB. The last visit retained 3.51 MiB more than the first. Waiting from 10 to 58 seconds saved less than 0.03 MiB each time. The first timed check after Back showed no focused element and zero flags. A read without input then found the expected second search result, confirmed again before the next Home.

On the same guest, pressed Home once more from the search results after Back. PSS changed from 159.72 MiB before Home to 159.62 MiB (167.38 MB) at both 10 and 58 s. USS was 133.88 MiB at 58 s. The first background reading with zero flags took 0.404 s. Launch returned to the second card in the same process without playback. Main PSS was 160.72 MiB at the two return checks. No incident files or matching player, cleanup or trim warnings. This sequence included three prior live returns and reloading the grid. It does not isolate the cost of Back.

### Home from the catalog before playback

Private diagnostic 141 used the same application source as 140 with [the mapping counters from 132](#which-cover-cache-was-released), a loopback selector and numeric cover callbacks. Ran `docker compose run --build --rm -T -e BUILD_NUMBER=141 -e VEGA_TARGET=aarch64 build sh docker/build.sh` in a temporary archive. Application types, VPT, ABI and 16 entries passed. SHA-256 `4b0afbf6914d042a1b6442f900fb0362cc5cd1411af00b43730ff9afd8270384`.

Used separate empty simulator profiles and the same Popular → Live → CS2 search as in [the cast comparison](#build-140-and-117-matched-casts). Stayed on the first result without opening a player. Pressed Home three times with 16 s away each time. Each visit sampled the live process with `vlcm dump-state rm` and sampled its own mappings immediately before background cleanup and at the start of the next active callback, before remounting the grid. No signed-in account, real TV, social action or cast. Compared ordinary cleanup, skipping only the hidden cover purge, and asking the allocator to return free pages once more on completion of that purge while still hidden.

| 141, MiB | Normal | Skip cover purge | Extra trim |
| --- | ---: | ---: | ---: |
| External PSS before first Home | 115.16 | 115.11 | 113.95 |
| External PSS at 15 s, visits 1 / 2 / 3 | 118.57 / 119.69 / 120.05 | 124.10 / 125.22 / 125.67 | 116.76 / 118.21 / 118.48 |
| Direct allocator mappings before / after first Home | 10.49 / 4.59 | 10.98 / 10.98 | 10.98 / 4.59 |
| Direct mappings at third return | 2.12 | 10.98 | 2.12 |
| Anonymous bytes before / after first Home | 59.83 / 55.36 | 60.52 / 61.77 | 60.07 / 54.66 |
| Anonymous bytes at third return | 56.79 | 63.30 | 56.82 |
| File mapping PSS before / after first Home | 62.74 / 70.94 | 62.03 / 70.11 | 61.36 / 69.29 |
| Of that, media-related names before / after | 1.29 / 7.00 | 1.11 / 6.78 | 1.07 / 6.74 |

The cover purge completed three times in each enabled profile. Two cover error callbacks occurred with normal cleanup, including one before the first Home. None appeared in the other profiles. Public covers can differ, and monitoring could start after the initial load. All nine returns restored the first card in process, with zero playback flags. No observed player or cleanup warnings and no incident files. The extra trim had no clear advantage. Retain ordinary cleanup.

The first Home increased PSS even where anonymous memory fell. All three profiles gained about 8 MiB of PSS on file mappings despite no playback. About 5.7 MiB of each gain came from paths with media-related names. The sums of `Anonymous` in `smaps`, file mapping PSS and direct allocator sizes overlap. Do not add them or treat a pathname as an allocation stack. Follow up on the import of `VideoPlayer` when the background callback first uses `releaseForBackground()`.

**Picture sampling limitation.** On the extra-trim profile, two of six additional full-screen captures of a visible catalog were completely black while the expected focus and application state remained available. Other captures showed image variation across all six cover regions. Focus also moved right and back correctly. The cause was not identified. Prior picture-pair counts describe changes between captures. They did not independently exclude every black capture and cannot establish continuous rendering. Use the media clock and state alongside these counts. For new playback checks, discard all-black central images, retry with a bound and count excluded captures separately.

### Avoid loading the video SDK on the first Home

The first call to `releaseForBackground()` loaded the lifetime module. Defining its `PlaybackVideo` subclass resolved the native video package even with no owner. Moved that subclass intact to `src/media/playbackVideo.ts`. The owner now uses only a type import. The release queue, synchronous Home handling and player settings are unchanged.

Private diagnostic 142 was identical to 141 apart from the split. Ran the same AArch64 command with `BUILD_NUMBER=142`. VPT, ABI, application types and 16 entries passed. SHA-256 `8e1e5a13f6f3c75f5eac43eca80617e8ff8059568e1409be286c35256cf278e5`. Used the normal cover setting and repeated [the three catalog Home visits](#home-from-the-catalog-before-playback).

| 142, no playback yet | Before Home | First return | Second return | Third return |
| --- | ---: | ---: | ---: | ---: |
| External PSS, before or at 15 s away (MiB) | 116.78 | 110.18 | 111.57 | 111.96 |
| Anonymous bytes (MiB) | 60.32 | 53.76 | 55.01 | 55.34 |
| File mapping PSS (MiB) | 63.95 | 63.87 | 64.09 | 64.09 |
| Direct allocator mappings (MiB) | 10.98 | 5.08 | 2.12 | 2.12 |

On the first return, PSS of the media-related files stayed at 1.28 MiB. The first Home reduced external PSS by 6.61 MiB in this run. With 141 and ordinary cleanup it increased by 3.41 MiB. These are separate guests with some initial differences in file PSS and cover loads. All three returns kept the process, first card and zero media flags. All three purge calls completed. No cover error callback observed.

On that same guest, then cast the [rolling HLS control](#reproducible-rolling-hls-control) twice for 25 s and used Home for 16 s each time. Both passed all 22 scheduled checks from second 3, both sender clocks advanced and all four picture pairs changed. All eight individual pictures had nonzero central luminance. Both returns restored the same card, followed by one more Home from the catalog. No incident files or observed player or cleanup warnings.

| After media, MiB | First cast | Second cast | Home from results |
| --- | ---: | ---: | ---: |
| PSS at 15 s | 146.31 | 149.99 | 152.96 |
| PSS of file mappings before render | 88.19 | 88.19 | 88.19 |
| Of that, media-related names | 19.02 | 19.02 | 19.02 |
| Matched secondary heap PSS | 38.44 | 41.80 | 44.05 |
| Anonymous bytes | 67.67 | 71.34 | 74.34 |
| Direct allocator mappings | 2.48 | 2.48 | 2.48 |

Once the app played media, the file pages were present on all three returns. Secondary heap growth also persisted. The import change helps the browsing case only. Keep this separate from the open post-playback target.

Checked both versions with the production Babel configuration and Metro inline requires in an isolated Node harness. The idle release loaded the video package once before the change and zero times afterward. A subsequent playback loaded it in either version and preserved surface, pause, detach and release order. `node --require ./tools/register.cjs --test src/media/lifetime.test.js` first failed on the SDK's caption view import and passed after the split. Compared the three production source files byte-for-byte with the split used in 142. Committed the change and updated tests as `78f01df477f5c777e817026ed53a3ce8611634d1`. Host `npm run typecheck`, `npm run format:check`, `npm test`, `npm run test:client` and `npm run test:soak` passed with 44 known vendor diagnostics and 14 + 105 + 38 passing tests, zero skips.

### Extra collection after clearing the grid

Repeated the 142 schedule on a new profile with an extra collection and trim as soon as the hidden cover purge resolved, provided the app was still hidden. This control includes a possible extra collection on the media path, independent of the normal adapter completion. Confirmed six successful collector calls in that branch. Same diagnostic package. No extra collection in the checked-in application.

| Measurement, MiB | 142 ordinary | 142 extra collection |
| --- | ---: | ---: |
| PSS at 15 s before playback, visits 1 / 2 / 3 | 110.18 / 111.57 / 111.96 | 107.55 / 108.36 / 108.55 |
| Anonymous bytes at the third return | 55.34 | 53.29 |
| PSS at 15 s after casts 1 / 2 and Home from results | 146.31 / 149.99 / 152.96 | 144.45 / 152.92 / 153.96 |
| Secondary heap PSS before rendering after those visits | 38.44 / 41.80 / 44.05 | 38.53 / 46.62 / 47.37 |

The extra profile started 1.69 MiB lower and had 1.02 MiB less file PSS at the end. It still missed the target on all three exits after playback. Both casts passed the 44 media checks, all four picture pairs had changes with eight nonblack captures and both clocks advanced. All returns kept the expected card and process. No matching warnings or incident files. The small pre-playback difference did not carry through to the two later exits. Skip the extra collector call.

### Resident space at the ends of secondary heaps

The simulator reported glibc 2.35. In the upstream [allocator's XML accounting](https://github.com/bminor/glibc/blob/glibc-2.35/malloc/malloc.c#L5285-L5389), the total free space includes a free block at the end of each arena, called the top chunk. The listed sizes include the unsorted bin and exclude the top chunk. See the [GNU change to include this block](https://sourceware.org/pipermail/libc-stable/2019-January/001026.html). In the same version, [explicit trim](https://github.com/bminor/glibc/blob/glibc-2.35/malloc/malloc.c#L4617-L4682) scans eligible free blocks in bins and takes the top-shrink path only for the main arena. Secondary top space can change with subsequent allocator activity. This is a reading of the upstream source, subject to vendor patches.

Applied the [separate lower estimates](simulator.md#estimating-resident-free-space) to 34 retained numeric snapshots with this breakdown, including a fourth on-demand snapshot on 127. Confirmed 29 secondary arenas before first playback on 142 and 31 after playback. An initial check requiring 31 for every sample caught this difference. Required exact matching by extent size and multiplicity within each snapshot. Rechecked each of three totals in original order and two shuffled orders against a separate Python calculation using `node` and `tools/compare-memory.cjs`. All 306 comparisons agreed.

| Run and visits | Lower estimate for all free space (MiB) | In listed free blocks (MiB) | In top chunks (MiB) |
| --- | ---: | ---: | ---: |
| 127, public live 30 min, returns 1 / 2 / 3 | 12.49 / 14.24 / 14.96 | 3.28 / 3.56 / 3.26 | 3.24 / 4.16 / 4.40 |
| 137, first and sixth returns | 7.08 / 19.18 | 1.46 / 1.43 | 2.40 / 9.76 |
| 139 with audio, first and sixth | 6.51 / 15.40 | 1.76 / 1.58 | 1.66 / 8.11 |
| 139 without audio, first and sixth | 8.64 / 20.63 | 1.46 / 1.22 | 1.60 / 5.73 |
| 142 ordinary, third catalog return and second cast | 2.12 / 12.17 | 1.31 / 3.28 | 0.46 / 3.89 |
| 142 extra collection, same two points | 3.52 / 16.16 | 2.21 / 1.93 | 0.40 / 9.35 |

This is evidence that some free storage at the ends of secondary heaps remains resident, including after a second collection. It helps explain why another explicit trim need not return all the free space. Each column is a separate lower estimate. They cannot allocate every byte to a category, establish a leak or identify a caller. No direct manipulation of allocator-owned pages or process-wide allocator changes.

## Local build 143

Used a clean archive of `78f01df477f5c777e817026ed53a3ce8611634d1` and Vega SDK 2.0.15159. The application differs from 140 only in the [separation of the video SDK from the lifetime module](#avoid-loading-the-video-sdk-on-the-first-home). No diagnostic instrumentation or experimental collection setting. Kept build 90 public and this candidate local.

```sh
docker compose run --build --rm -T -e BUILD_NUMBER=143 -e VEGA_TARGET=aarch64 build sh docker/build.sh
docker compose run --build --rm -T -e BUILD_NUMBER=143 build sh docker/build.sh
```

| Package | Bytes | SHA-256 |
| --- | ---: | --- |
| `bilibili-vega-1.0.1-143-aarch64.vpkg` | 2,336,691 | `758f3de796efb7c119f78507b9a72658fc743028ed39bdbd7ac1f9e739fd3a1b` |
| `bilibili-vega-1.0.1-143-armv7.vpkg` | 2,300,465 | `b46e141bcbcebc3d3407bbbf43692673f30d02712ebfb9d55748f4d6ad11348d` |

Both passed strict application types, VPT, ABI, 16 package digest checks and SHA-256. Repeated `vpt validate --validate-third-party` and `vpt unpack` on the host and checked the FastImage alias in each target. The [same marker scan as 140](#local-build-140) found no private probes or fixtures in 20 unpacked file entries per target. Copied only the two release packages and their sidecars to unoccupied paths in the ignored `dist/` directory. Compared the files byte-for-byte to the builds. AArch64 simulator only. No installation of the ARMv7 package.

### Build 143 public playback and remote

On a fresh guest, followed the catalog-only sequence first. After the third in-process return from Home, opened the first CS2 search result. The first pair of consecutive full readings started 2.756 s after OK. Used five bounded attempts per picture, discarding central samples that were entirely black. All five live pairs changed and none of their ten captures needed a retry.

**Initial playback was unstable.** The first 120 one-second checks included 109 with three flags, nine with one flag and two with none. The incomplete readings were at seconds 7–8, 10–12, 14–16 and 18–20, counting from zero after the initial picture checks. The next 99 readings were full. No manual intervention. After the incomplete period the menu showed Auto, tier 250 and line 2 of 2 at player times 0:25 and 1:09. No observation of the initial line. The apparent recovery does not establish whether the client, broadcast or network caused the gaps.

The 24 regular five-second PSS samples gave 168.47 / 177.29 / 178.06 MiB at median / P95 / peak. The separate one-second series contained one anomalous reading of 97.15 MiB at second 59, between 168.77 and 169.07 MiB. All three were foreground with three flags, zero swap PSS and zero DRM. Retain the anomaly and use the same five-second schedule as the prior reference.

Home first showed background with zero flags at 1.908 s. PSS was 148.29 MiB at 10 s and 148.27 MiB (**155.47 MB**) at 58 s. USS at 58 s was 124.45 MiB. Automatic return reached the first full reading of two in 3.009 s. All 12 follow-up checks had three flags. Back restored the original card in the same process without media. Sent Right, Right, Down, Left, Left, Up three times. All 18 keys reached the expected card with no extra input. Time from dispatch through observing the expected geometry in the automation tree was 324.5 ms at median, 351 ms at maximum. This includes bridge and tree-query time. Returned through Live to Popular.

**On demand.** In the same process, opened `ep32374` through guest search and confirmed DASH. All 60 one-second samples reported three flags. PSS on 12 five-second samples was 165.63 / 167.85 / 167.85 MiB at median / P95 / peak. The first background reading without flags took 0.859 s. At 58 s, PSS was 158.79 MiB (166.50 MB) and USS 134.85 MiB. A prompt appeared with no playback flags. OK to the first of two full readings took 3.001 s, followed by 20 full checks out of 20. Back restored the first Popular card at 162.35 MiB PSS without media.

Two of three DASH picture pairs changed. The last pair was unavailable after five all-black central samples. Reopened the same episode, checked the clock, moved the seek preview to 66 s and confirmed. An initial attempt to find the preview by focus had timed out, so the rerun checked the visible menu state before sending the key. With the controls visible, the clock went from 68 to 108 s across 41 full media checks. None of the 41 repeat captures was all black. Consecutive central regions remained identical at 84–95 s and changed again at 96 s, consistent with [the earlier still interval](#half-an-hour-without-live-overlays) and [the frame counter check](#isolating-catalog-images). The unavailable picture pair remains a missing observation.

**Unexpected retention after preview and seek.** At about 3.7 s after Back the app reported 232.32 MiB PSS. Once idle it was still at 215.24 MiB. The next Home cleared flags by 0.402 s and left 215.09 MiB (**225.54 MB**) PSS and 191.09 MiB USS at 10 and 58 s. No matching warning or incident files. The session included prior live and on-demand playback, a preview, an actual seek and 41 additional captures. Isolate the preview separately before assigning a cause.

### Isolating the seek preview image

Private 144 used source `78f01df`, numeric native mapping snapshots, the same 142 collector and a selector served on loopback. Added measurement points on preview open, image load, preview dismissal and about 1.86 s later. Ran `docker compose run --build --rm -T -e BUILD_NUMBER=144 -e VEGA_TARGET=aarch64 build sh docker/build.sh`. Application types, ABI, VPT and 16 entries passed. SHA-256 `267feaf0292f0789acca7d3a85a47d52baa8b7f46bfd6e1e516c31b3b752eb3d`. No SDK probes or selectors in the product.

From a fresh guest on each run, opened the public DASH episode through Search, waited for normal playback and pressed Right four times. The first target was 23 s and the last was 53 s. Kept the preview on the last tile for two numeric crop checks. Canceled with Back, verified playback around 26 s, then exited to Popular without confirming a seek. Waited over eight seconds on the grid before Home. Compared the ordinary Image component to FastImage with the same source, HTTP cache policy, unchanged tile layout and a memory purge 550 ms after dismissal.

| 144, MiB | Ordinary preview | FastImage with delayed purge |
| --- | ---: | ---: |
| External PSS before / during preview | 142.80 / 195.98 | 142.56 / 195.61 |
| Direct allocator mappings before / on load | 2.48 / 51.92 | 2.64 / 52.08 |
| Direct mappings 1.86 s after cancel | 51.92 | 2.64 |
| PSS at the same snapshot | 196.26 | 147.09 |
| PSS after Back to the grid | 197.58 | 148.05 |
| PSS / USS at 15 s on Home | 197.55 / 172.48 | 148.08 / 122.27 |
| PSS at 15 s on Home in MB | 207.15 | 155.27 |

**One decoded image accounts for a separate retention spike.** The preview is one tile of a 10 × 10 sheet. Image reported 4,800 × 2,700 pixels. At four bytes per pixel that is 51,840,000 bytes or 49.44 MiB. In both cases a single additional direct allocation of that size appeared on image load. FastImage reported layout dimensions of 2,304 × 1,296 but the allocation was just as large. Only the latter returned to its earlier direct-mapping size. Its 15-second PSS was 49.47 MiB lower. This also reproduces the increase with no committed seek or repeated screen capture loop. The two preview regions had the same measured luminance deviation (14.239) and were stable while waiting. The playback images changed on both sides of cancel. Both profiles returned to the same card with no media flags. No observed player or cleanup warnings and no incident files.

**Direct Home from the open preview still failed the memory target.** Reopened the episode on the FastImage profile. With the preview visible, moved from 86 to 226 s with 14 Right presses and back with 14 Left presses. The center of the preview changed and then matched the original. Home left PSS at 198.84 MiB (208.50 MB) at 15 s even though the memory purge promise had completed. At the start of the next active callback, the allocator still reported 52.08 MiB of direct mappings, but the subsequent mapping scan already saw total PSS of 149.51 MiB. These observations are sequential and can straddle release. The confirmation prompt held at zero flags. OK resumed in 2.002 s, the 12 checks were complete and Back restored the grid. Test reducing the actual decoded source size before relying on purge timing.

### Changing the seek image request and purge timing

Used the same private 144 AArch64 Docker command, replacing the build number. Both archives retained numeric-only counters, the same guest release check and cover rendering. 145 added a delayed purge control and classifications of the preview address. 146 could also test width requests on unsigned JPEG sheet paths on the image host and retry the unmodified image on failure. No media or thumbnail addresses in the reports. Application types, VPT, ABI and 16 entries passed.

| Diagnostic | SHA-256 |
| --- | --- |
| 145 | `2789fdff4f9d49822e727d86a3a6894284a73150469a0b50bc46b728cdeb52f9` |
| 146 | `c374550f8b252e4ad471db12df82e16ddbe50f9b571ace38f19316c3839235fe` |

On 145, the test sheet failed the catalog's path condition. No width request was sent. Repeating the cancellation case gave **2.48 → 51.92 → 2.48 MiB** of direct mappings before, on load and after dismissal. After Back and Home, PSS was 146.80 MiB at 15 s. Use this as another check of the purge with the full image.

On fresh profiles, opened the same episode. Pressed Right four times to show the preview, then Right 14 more times and Left 14 times. Each later target showed a different tile. Returning to the original target restored the same tile. Used Home while the preview was still open. In the delay test only, repeated the ordinary purge after the pending media release completed, while still hidden. Its setup overlapped a host build. The smaller-request trials did not use that extra purge.

| Observed value | 145 extra purge, original | 146 width 2,400 | 146 width 1,920 |
| --- | ---: | ---: | ---: |
| Increment in direct mappings on image load (MiB) | 49.44 | 12.36 | 7.91 |
| Approximate time between open and load markers (s) | 0.51 | 2.95 | 2.84 |
| Direct mappings at Home (MiB) | 51.92 | 15.00 | 10.55 |
| Main PSS at 15 s on Home (MiB) | 183.49 | 147.69 | 149.89 |
| Main PSS at 15 s in MB | 192.40 | 154.87 | 157.17 |
| Main PSS at the confirmation prompt (MiB) | 134.13 | 135.52 | 142.13 |
| OK to full flags (s) | 2.506 | 2.508 | 3.000 |

Both purge calls on the original completed but the large allocation remained during Home. With width requests the observed increments correspond to 2,400 × 1,350 and 1,920 × 1,080 at four bytes per pixel. Both avoided the original fallback. Width 1,920 cut this single allocation by about 84%. The last guest began with higher PSS than the other two. Do not infer a ranking from total PSS in these different processes. The load markers include metadata, network, decoding and log collection. They are neither server timings nor guarantees.

Reopened the episode in the 1,920 profile and confirmed a seek to 112 s. The load marker arrived about 0.31 s after the preview marker, with a host build still in progress. A repeated request can be faster, but cache status was not recorded. The clock reached 117 s, both sampled picture pairs changed and Back restored the grid. On this second decode, direct mappings stayed at 2.64 MiB. In-use allocator bytes rose from 47.52 to 55.77 MiB and fell from 56.70 to 48.57 MiB between dismissal and the delayed reading. On the later Home, matched secondary heap PSS was 59.75 MiB and total PSS 167.93 MiB (176.09 MB). The two profiles of one image allocation show why counting only direct mappings will miss some later increases. No claim of a fixed allocator threshold. No incident files or observed player or trim warnings.

### Comparing smaller preview sheets

Built private 147 from the same base as 146 and the same AArch64 Docker command, with `BUILD_NUMBER=147`. Application types, ABI, VPT and all 16 entries passed. SHA-256 `272187917c37cf3e7091bc8638833d8021e1f1af28406fd11c70250d725fab61`. Recorded event order in the player and at the root. Used the [same open-preview Home sequence](#changing-the-seek-image-request-and-purge-timing) on fresh profiles. No concurrent builds during these measurements.

| 147, open preview | Original with blur listener | Width 1,600 | Width 1,280 |
| --- | ---: | ---: | ---: |
| First and later target (s) | 48 / 188 | 49 / 189 | 48 / 188 |
| PSS before showing preview (MiB) | 143.11 | 142.28 | 142.10 |
| Change in direct mappings on load (MiB) | 49.44 | 5.49 | 3.52 |
| Approximate open to load markers (s) | 0.51 | 1.52 | 1.02 |
| PSS at 15 s Home (MiB) | 191.65 | 144.91 | 143.01 |
| PSS at 15 s Home (MB) | 200.96 | 151.95 | 149.96 |
| PSS at the confirmation prompt (MiB) | 142.40 | 139.55 | 139.64 |
| OK to full playback flags (s) | 3.253 | 2.502 | 2.507 |

The first profile attempted to unmount the image on blur. All three profiles reported the background callback, overlay unmount and active callback in that order. No earlier blur or reconfigure callback was observed. Do not rely on those events. In each run the image region changed on moving ahead and matched the original after moving back, playback waited for confirmation, all 12 checks after confirmation were full, and Back returned to the first Popular card. No matching warnings or incident files. Only the narrowest preview crossed the threshold, with just 0.04 MB to spare in that run. This is within ordinary variation.

**Choice in `6f66f8a5b0c9f5473476b71d7c80fc5036e77f37`.** Request a width of 1,280 for eligible 10 × 10 JPEG preview sheets. This gives 128 × 72 source pixels per tile in the tested episode, with the same on-screen crop and positioning. It trades thumbnail detail and potentially slower initial loading for about 93% less decoded storage. Playback requests and the on-screen seek time do not depend on thumbnail success. Keep unrecognized or already transformed URLs unchanged. Retry the original if the smaller image fails. The larger footprint can recur on those paths. Release the memory cache when the image source changes or the sheet unmounts. Unlike the timed diagnostic, the app uses a React cleanup to cover dismissals and immediate exits. No delayed task can fire after navigation, and movement within a sheet keeps the same source.

The three original seek image tests first failed, then passed. Added another test for unrecognized and already transformed URLs, other grids and untrusted hosts. Ran `node --require ./tools/register.cjs --test --test-name-pattern='seek preview|seek sheet' tools/client.test.cjs` (4/4), `npm run typecheck`, `npm run format:check`, `npm test`, `npm run test:client` and `npm run test:soak`. All passed with 44 known vendor diagnostics, 14 + 109 + 38 passing tests and zero skips. Verify the release timing and the open-preview path separately in the uninstrumented app.

## Local build 148

Built from `6f66f8a5b0c9f5473476b71d7c80fc5036e77f37` on `perf/background-memory` in an isolated archive with Vega SDK 2.0.15159. Includes [the smaller seek sheet](#comparing-smaller-preview-sheets) and the earlier [catalog and playback changes](#local-build-143). No physical installation or publication.

```sh
docker compose run --build --rm -T -e BUILD_NUMBER=148 -e VEGA_TARGET=aarch64 build sh docker/build.sh
docker compose run --build --rm -T -e BUILD_NUMBER=148 build sh docker/build.sh
```

| Package | Bytes | SHA-256 |
| --- | ---: | --- |
| `bilibili-vega-1.0.1-148-aarch64.vpkg` | 2,336,945 | `264af78d3dce77c6dedc879a98541ea163ea30281394e81326bb7f069006d117` |
| `bilibili-vega-1.0.1-148-armv7.vpkg` | 2,301,113 | `66aee51a0ee6caa753195bad61704a40b2313ed8f046d03eb51b07c946d73e1f` |

Both passed the strict application type check, VPT, ABI, all 16 package entry checks and SHA-256. Repeated host validation with `vpt validate --validate-third-party` and `vpt unpack`, checked the relative FastImage link and verified the 20 unpacked files per target against the same test markers as 143. No matches. Checked byte equality after copying both release packages and their digests to the local ignored output directory without replacement.

### Build 148 and 143 seek preview comparison

Ran [the three preview sequences](simulator.md#comparing-seek-previews-in-unmodified-packages) on unmodified AArch64 packages in order 148 then [143](#local-build-143), with one fresh simulator profile per package. Verified hashes and an empty application list for this package before installation. Used guest playback of the same public DASH episode. No application counters or concurrent package builds. Used Appium for the remote, `vlcm dump-state rm` for main-process PSS and the SDK incident export. These are sequential visits in each process, with different starting positions and ordinary network variation.

| PSS in decimal MB | 143 | 148 | Reduction |
| --- | ---: | ---: | ---: |
| Before the first preview | 150.09 | 148.85 | 1.23 |
| First preview after four Right presses | 206.36 | 155.56 | 50.80 |
| 15 s on Home after cancel, Back to catalog | 208.41 | 153.64 | 54.77 |
| 15 s on Home with preview open | 210.98 | 163.02 | 47.97 |
| 15 s on Home after confirmed seek, Back to catalog | 220.37 | 179.69 | 40.68 |

Deltas use the underlying MiB readings before conversion and rounding. The first preview raised foreground PSS by 53.67 MiB on 143 and 6.39 MiB on 148. This difference is consistent with the [decoded sheet measurements](#comparing-smaller-preview-sheets). It includes playback activity and is not a measurement of the exact allocation. PSS at 10 and 15 seconds differed by at most 0.001 MiB. Background USS at 15 seconds was 173.09 / 175.54 / 184.43 MiB and 121.47 / 130.42 / 146.32 MiB, respectively. All six observations were above 150 MB. The smaller sheet addresses one source of memory, while repeated playback still raises the baseline.

- Cancel left the playback clock at 25 s for a 52 s target on 143 and 26 s for a 53 s target on 148. The first and third sequences each had two changing picture pairs per version.
- The second preview moved from 83 to 223 s and back on 143, and from 85 to 225 s and back on 148. The two crops differed by 176.978 and 175.946 mean grey levels, respectively. Both returned to an exact match. The first background sample with zero media flags was at 1.910 s on 143 and 0.406 s on 148. All four exits via the catalog reached that state by 0.410 s.
- Both returns showed the confirmation prompt with zero flags. OK to the first of two full readings was 2.504 and 2.254 s. Both initial picture pairs changed and all 12 subsequent one-second checks per version were full. On both versions, the later pair was unavailable after five all-black captures. The clocks then showed 91 and 93 s. This overlaps the [previously measured still interval](#isolating-catalog-images). Do not count the missing observations as passes.
- Confirming 146 and 148 s yielded 151 and 152 s in the menu. All exits restored the card in the same process. No observed matching warnings or incident files on either profile. No hardware measurements.

### Build 143 and 140 catalog comparison

Repeated the [pre-playback catalog test](#home-from-the-catalog-before-playback) on the uninstrumented release packages in order 143 then 140. Used fresh AArch64 profiles, Popular → Live → CS2 search, without opening a room, three 16-second Home visits, and the SDK resource manager. The first card stayed at (50, 158) in both runs. The comparison isolates the [idle media import change](#avoid-loading-the-video-sdk-on-the-first-home), also included in 148.

| Main process | 140 | 143 |
| --- | ---: | ---: |
| Initial PSS, MiB | 116.22 | 114.45 |
| 15 s on Home, PSS in MB | 125.12 / 126.31 / 126.51 | 113.09 / 114.59 / 114.89 |
| 15 s on Home, USS in MiB | 98.18 / 99.32 / 99.64 | 88.61 / 90.01 / 90.30 |
| First background sample with zero media flags, s | 0.403 / 0.403 / 0.406 | 0.409 / 0.410 / 0.403 |

All six visits were within budget. Each profile kept the process and restored focus with zero media flags throughout. Each had five nonblack grid captures. Three black captures were discarded on 140 and two on 143. Cover contents were not fixed. No matching warnings or incident files. The initial readings differed by 1.77 MiB. The change from foreground to the first background reading was +3.10 MiB on 140 and −6.60 MiB on 143. These results only apply before starting media.

### Build 148 public live return

Used a fresh AArch64 simulator profile with the unmodified package. Opened the second guest result for `24h`, the [search route used with 140](#build-140-completed-public-live-session). This is a short public check, with no assumption that the room or source stayed the same. From OK to the first of two complete polls took 2.760 s. All 120 one-second checks had all three media flags. The quality menu at 0:44 and 1:28 showed Auto, tier 250, line 1 of 2. No manual recovery or quality selection. The 24 five-second readings gave PSS 163.94 / 172.03 / 172.10 MiB and USS 138.09 / 146.18 / 146.25 MiB at median / P95 / peak.

After Home, the first background reading with zero media flags was at 1.901 s. At 10 and 58 s main PSS was 147.29 and 147.26 MiB. At 58 s USS was 121.43 MiB and PSS was **154.41 MB**, 4.41 MB above target. After a minute on Home, playback resumed automatically in 2.003 s from launch dispatch, timed to the first of two full readings 250 ms apart. All 12 further checks were full. Across the run, the five picture pairs changed without black retries. Back restored the same card in process with zero media flags. No matching warnings or incident files. These samples do not verify sound or every frame, or resolve previous public stream timeouts.

Keep HLS and DASH on MSE. Amazon's [playback mode guidance](https://developer.amazon.com/docs/vega/2.0/media-player-select-playback) restricts direct URL mode to non-adaptive sources. Switching the same live stream to a URL property to avoid the [early MSE activity](#which-mappings-survived-the-first-write) would rely on unsupported behavior.

### Build 148 sustained HLS

Repeated the [same four casts](simulator.md#comparing-cover-cleanup-in-unmodified-packages) on the unmodified AArch64 package in a new guest. The tree again contained 6 / 9 / 6 card positions on Popular / Live / CS2 search. The launch check initially reported no focused item. The next read, before the first key, found the first card. No in-app memory probes or concurrent builds. Used the [same generated 1080p60 stream](#reproducible-rolling-hls-control) as on 117 and 140. These casts bypass room selection, chat and automatic return. The [public room test](#build-148-public-live-return) covers the latter.

**Three short casts.** All 66 observations from second 3 through 24 had full media flags. Six of six picture pairs changed. Each cast made 12 playlist, one initialization and 15 media requests. The two clock readings were 13 → 31 s, 13 → 32 s and 14 → 32 s. Each Home restored the original card in process with an empty receiver. Initial PSS was 116.51 MiB. The first sample with background state and no media flags took 0.410 / 0.855 / 1.907 s. At 15 s, PSS was **150.62 / 158.53 / 158.54 MB** and USS was 117.82 / 125.36 / 125.38 MiB. All three were above the target.

**Thirty minutes after the three short casts.** The [two previous runs](#build-140-and-117-sustained-hls) and this one each had 1,800 full one-second observations, 360 memory samples and 30 changing picture pairs. On 148, all 60 captures had nonzero central luminance without retries. The sender's whole-second clock read 12, 313, 613, 913, 1,213, 1,514 and 1,814 seconds. The sender reports a live stream position. Its 1,802 s change does not imply a different test duration. At the origin there were 903 playlist requests, one initialization and 905 media requests. The largest start-time offset of any scheduled one-second poll was 0.871 s.

| Same fixture, one run per build | 117 | 140 | 148 |
| --- | ---: | ---: | ---: |
| PSS before long cast (MiB) | 160.63 | 152.75 | 155.29 |
| Playback PSS median / P95 / peak (MiB) | 193.52 / 193.74 / 193.75 | 181.52 / 184.02 / 184.97 | 182.71 / 184.56 / 185.21 |
| Playback PSS median (MB) | 202.92 | 190.33 | 191.59 |
| Playback USS median / P95 / peak (MiB) | 167.86 / 168.09 / 168.09 | 155.90 / 158.41 / 159.36 | 156.89 / 158.75 / 159.40 |
| First background reading with zero flags (s) | 0.403 | 1.908 | 1.905 |
| PSS at 10 s / 58 s on Home (MiB) | 164.86 / 164.84 | 154.37 / 154.35 | 154.33 / 154.30 |
| USS at 58 s (MiB) | 139.20 | 128.76 | 128.50 |
| PSS at 58 s (MB) | 172.85 | 161.85 | **161.79** |

On 148 the six five-minute PSS medians were 181.88, 182.35, 183.63, 182.38, 183.17 and 183.28 MiB. Swap PSS and DRM were zero. At 58 s on Home the process used 0.99 MiB less than it did immediately **before** the sustained cast, after three earlier exits. That starting state was already above 150 MB. The final PSS was 11.06 MB below 117, still **11.79 MB over target**. The 0.06 MB difference from 140 is well within ordinary variation. The preview is never opened in this test. The app returned to the original card with zero media flags, an empty receiver and PSS of 156.59 MiB. No matching warnings or incident files. These results do not establish a continuing leak during a single uninterrupted play.

## Following individual pages during playback

Additional measurements only in temporary AArch64 archives based on `6f66f8a5b0c9f5473476b71d7c80fc5036e77f37`. The simulator, SDK and release packages were unchanged. Used the [generated live workload](simulator.md#repeated-home-during-the-same-live-session) with six fixture cards, no covers, chat or danmaku, a 1.6 s hold on the first large media response and six Home visits. Observed the first play for 24 seconds after the initial picture check and each subsequent play for 12 seconds. The last relaunch checked the picture and Back. These measurements include native probes and intentional delays. They cannot replace the [unmodified package comparison](#build-148-sustained-hls).

### User-space sampling control

After the [Heaptrack startup failure](#native-heap-investigation) and [SDK profiler incompatibility](#trimming-before-media-detach), tested whether the application could sample its own minor page faults. Built local diagnostic 149 with `docker compose run --build --rm -T -e BUILD_NUMBER=149 -e VEGA_TARGET=aarch64 build sh docker/build.sh`. Strict application types, ABI, VPT and 16 entries passed. SHA-256 `91c803a3ece8fc785ff0ef7d5df648e00f0e5b50934c7a649f7edf9d8d1955b0`.

The first [user-mode event request](https://man7.org/linux/man-pages/man2/perf_event_open.2.html) on the calling thread returned `ENOSYS` (38). The control stopped at that point and disabled collection. No fault samples or call chains were recorded. No attempt to change system settings. A separate offline reader initially accepted a nonzero failure stage with a zero error code. After fixing this in the private harness, 104 generated tests covered valid batches, missing or truncated data, failed calibration and error markers. These parser tests do not establish profiler availability.

The ordinary mapping counters continued. All 84 one-second observations were full and 13 picture pairs changed. Six readings at 10 s on Home were 122.94, 126.70, 129.41, 129.34, 132.69 and 133.80 MiB. Back restored the card. No observed matching warnings or incident files.

### Checking the page counts against private memory

Built 150 with the same Docker command and `BUILD_NUMBER=150`, using a separate temporary source archive. Application types, VPT, ABI and all 16 entries passed. Local diagnostic SHA-256 `c79a032f804ca6ec48cb6fe0a39478774d4738491a7b04ed6e9a8808f7cdaac4`. Replaced the event sampler with a C++ residency check using [mincore](https://man7.org/linux/man-pages/man2/mincore.2.html) on the app's own writable anonymous regions. The control started with zero of 64 new 4 KiB pages resident. After writing one byte on every other page, the answers matched all 64 expected states.

The six visits produced 72 snapshots. On every snapshot, one or two regions had different counts from the `smaps` PSS or private dirty values. Sum of absolute PSS differences within a snapshot ranged from 8 to 44 KiB. The readings are sequential and residency alone need not imply an equal private charge. In four snapshots immediately after the first large append the allocator's protected sizes also differed from the mapping sizes. **No complete visit on 150 passed the page-level checks.** Excluded these page counts from attribution.

All 84 one-second checks and 13 picture pairs passed. PSS at 10 seconds on Home was 132.03, 137.59, 138.11, 138.59, 140.19 and 145.13 MiB. The last reading exceeded 150 MB. Back restored the card with zero flags. No matching warnings or incident files. The diagnostic itself holds histories of page residency. Its total PSS is unsuitable for estimating the cost of the release build.

### Excluding regions with inconsistent page counts

Built local diagnostic 151 with the same Docker command and `BUILD_NUMBER=151`. Application types, ABI, VPT and 16 entries passed. SHA-256 `c87f99542bacbcab1b734f0e287040a8dc0ff5b4746184d557d7caf0244ab983`. Used the [per-region checks](simulator.md#checking-the-same-heap-pages-across-returns). The C++ probe now also excludes a whole region from the interval if its resident page count differs from private dirty or PSS at any point. It still requires complete allocator matches in each visit before assigning a stage. The first control remained a 64-page alternating pattern.

Checked the C++ summary routine with a host `clang++ -std=c++17 -Wall -Wextra -Werror` test. Used 120 synthetic histories of 110 page positions over 13 observations, with a pair of same-size regions and an excluded region. Compared all regions, then just the retained subset, against a separate Python calculation using set operations. All 240 summaries, 2,880 transition rows and 120 independent PSS series agreed. The test supplies page states directly. It exercises aggregation without relying on the simulator's page API.

Followed the previous schedule on a new guest, extending it to 12 Home visits. Changed the picture check to [retry black samples](simulator.md#comparing-seek-previews-in-unmodified-packages). The raw phase reconciliation initially failed on an observation that also failed the mandatory allocator match. Reject any such visit before attempting to reconcile its page changes. Never include it in the interval totals.

All 156 one-second observations and 25 picture pairs passed. All 50 captures were nonblack. Home cleared the flags by 1.984 s. PSS at 10 s grew from 132.50 to 158.64 MiB with a peak of 159.93 MiB. Three of 12 readings were within 150 MB. The 12 returns stayed in the process and Back restored the card. No observed matching warnings or incident files.

Across the 12 pre-render readings, first to last, main PSS moved from 132.45 to 158.72 MiB, secondary heap PSS from 29.68 to 53.73 MiB, and allocator bytes in use from 25.46 to 28.05 MiB. These are aggregate point measurements. The independent Python check matched 135 of 144 allocator snapshots to their mapping extents and reproduced all 135 interior capacities. Every mismatch was immediately after the first large append. Excluded visits 1–8 and 10 from the page transitions. Only visits 9, 11 and 12 had all 12 observations matched.

| Visit on 151 | Covered share of final secondary PSS | Newly resident pages | No longer resident | New pages in estimated free blocks at heap ends | Estimated resident interior at return (MiB) |
| --- | ---: | ---: | ---: | ---: | ---: |
| 9 | 78.38% | 1,106 | 769 | 1,009 | 29.58 |
| 11 | 78.39% | 1,041 | 639 | 863 | 28.12 |
| 12 | 77.96% | 459 | 648 | 384 | 27.43 |

These are 4 KiB page positions within the 30 of 31 regions that matched PSS and private dirty throughout each selected interval. Of 2,606 new positions, **2,256 (86.57%)** overlapped the estimated free blocks at heap ends on return. Another 2,056 positions disappeared, so the net rise across those intervals was only 550 pages. Of the 2,606 new positions, 1,334 first appeared before the first large append, 12 across the synchronous write, 804 between its updateend and the 5.2 s checkpoint, 191 later by Home and 265 during exit or before the next render. There were 2,549 with no later observed gap in their own interval. Counts include concurrent work. Do not extrapolate from these three later visits to the excluded early visits, the other regions or another device. Repeat with a different sampling point after the write.

### Page residency after updateend

Built 152 from a separate temporary archive with the same command and `BUILD_NUMBER=152`. Strict application types, ABI, VPT and all 16 package entries passed. Local AArch64 SHA-256 `a2b121700c9287bdd00811ba00ec487f608ea7e6dccc6d0d74cc40532760ba1b`. Used the same recognition rules and [12-visit test](#excluding-regions-with-inconsistent-page-counts) in a fresh guest. After the two pre-call readings, replaced the immediate post-call sample with the first updateend. Added a reading scheduled 1.2 s after that event. The 5.2 s reading still starts its timer when releasing the first held response. These are observation intervals, not per-function execution times.

The alternating-page control passed again. During the initial play, the 1.2 s, 5.2 s and Home samples each included an extra aligned 8 MiB region with 12 KiB resident. No allocator extent of the same size. It was absent after synchronous release. Excluded that visit without changing the match rules. It also lacked a previous return baseline.

The other **11 visits** matched all 12 allocator snapshots apiece. The offline check independently reproduced the candidate interior sizes for all 141 matched observations out of 144. Each first response hold contained exactly one 1,322,910-byte fragment. For page transitions, 29 or 30 regions per interval out of 31 agreed with private dirty and PSS at every comparison, including the previous return. Their combined PSS at the endpoints was 369,384 of 514,096 KiB (71.85%). Coverage within individual returns was 44.30–77.94%. Each remaining series also reconciled its page gains and losses against separately accumulated PSS totals at every step.

| First observed appearance of pages still present on return | 4 KiB page positions | Of these, inside estimated free blocks at heap ends on return |
| --- | ---: | ---: |
| Previous return to first media request | 65 | 37 |
| Request to first response hold | 710 | 673 |
| Hold through both pre-call samples | 95 | 65 |
| First large write through its updateend | 109 | 41 |
| Updateend to the 1.2 s sample | 7,301 | 6,534 |
| Next interval to the 5.2 s sample | 2,075 | 1,987 |
| Remaining playback to Home | 673 | 622 |
| Home through synchronous release | 487 | 474 |
| First trim through the next pre-render sample | 36 | 0 |
| **Total over selected intervals** | **11,551** | **10,433** |

- Of the 11,551 new positions, **10,433 (90.32%)** were inside the estimated interiors. This share ranged from 71.5% to 94.4% across visits. On return 12, 27.26 MiB of 41.36 MiB in the selected regions fell inside those interiors. They are free under the [allocator layout assumptions](simulator.md#checking-the-same-heap-pages-across-returns). This is not a measurement of safe or immediately available reclamation.
- **9,376 (81.17%)** first appeared between updateend and the 5.2 s sample. That interval accounted for a majority on 10 of 11 visits. By the last observed transition to resident, the same window accounted for 9,318 (80.67%). There was no intervening observed gap for 11,467 of the new positions. The two consecutive pre-call readings differed by 23 positions across the 11 intervals.
- Another 5,147 positions disappeared. The difference was 6,404 positions (25.02 MiB) summed across the selected intervals. A page can recur over several visits. The comparison set varies, so this is not the change in a single fixed set from the first visit to the last. The separate whole-process pre-render readings rose from 131.06 to 158.82 MiB, the matched secondary heap PSS from 27.76 to 53.26 MiB and allocator bytes in use from 25.45 to 28.11 MiB.
- Both this run and [151](#excluding-regions-with-inconsistent-page-counts) find a high share at the free ends. The timing split differs, especially for the periods before the first large write. Only three later visits on 151 qualified, with different sample timing. Neither experiment identifies a unique caller. Concurrent downloads, JS and native media work can all run in the highlighted interval.

All 156 one-second media checks and 25 changing picture pairs passed with no rejected black captures. Three of 12 Home observations at ten seconds met the target. Main PSS ranged from 131.12 to 160.07 MiB and ended at 158.76 MiB. All flags cleared by 1.975 s. All automatic returns kept the process. Back restored the card. No observed matching warnings or incident files.

### Testing delayed SVG loading in release packages

The earlier [lazy shape table](#delaying-the-mask-shape-table) reduced some read-only file PSS on the first Home. The [page residency results](#page-residency-after-updateend) describe only a subset of anonymous memory. To check for an independent saving in total PSS, compared ordinary AArch64 packages with no memory instrumentation.

Built temporary 153 from the [148 archive](#local-build-148) with only the shape table moved into the valid mask path. Confirmed all other source inputs were identical. The 153 version of `MaskedComments.tsx` matched the one tested in 126. The production Babel and Metro check went from seven early SVG export reads to zero and did not parse XML on either idle path. Wide text, valid vector rendering and invalid mask fallback passed on both. Ran `docker compose run --build --rm -T -e BUILD_NUMBER=153 -e VEGA_TARGET=aarch64 build sh docker/build.sh`. Application types, ABI, VPT and 16 entries passed. Local AArch64 SHA-256 `7d58f0eb21d02128ac75cdbb34bea9fabb4b2b861fe9ff26799dfdae02885270`. No corresponding TV build.

Used [three short casts per guest](simulator.md#comparing-cover-cleanup-in-unmodified-packages) in both package orders. The first run is the one already reported for 148, before its 30-minute cast. Each ran on a fresh AArch64 profile. The generated media was fixed. The public catalog could differ. Each profile showed the same number of card positions, six, nine and six. All 264 checks from second 3 onward were full. All 24 picture pairs changed, with 48 nonblack samples. Every sender clock advanced. Each cast made 12 playlist, one initialization and 15 media requests. Each relaunch restored the same card in process with no receiver media. All observed swap PSS and DRM values were zero. No matching warnings or incident files.

| Build, in test order | First idle PSS (MiB) | Home at 15 s, casts 1 / 2 / 3 (MB) |
| --- | ---: | ---: |
| 148 | 116.51 | 150.62 / 158.53 / 158.54 |
| 153 | 114.25 | 149.03 / 153.62 / 160.34 |
| 153 | 113.39 | 150.06 / 159.21 / 158.22 |
| 148 | 115.41 | 150.15 / 158.28 / 159.37 |

For 153 minus 148, the six matched differences in 15-second PSS were −1.519, −4.676, +1.719, −0.082, +0.889 and −1.096 MiB. The median was −0.589 MiB. Matched USS increased by 0.608 MiB at median. Only one of the six 153 exits fell below 150 MB, on a guest already 2.261 MiB lower before first playback. Comparing each Home reading to its own pre-cast state, the change was 1.091 MiB higher at the median on 153. No consistent improvement. Keep the existing mask path and both overlay features. The results apply to ordinary playback with the overlays off. Heavy chat traffic is a separate workload.

## Build 148 handoff

**2026-12-31.** Resume from the local `perf/background-memory` branch. The last application source is `6f66f8a5b0c9f5473476b71d7c80fc5036e77f37`. Subsequent commits on this pass are documentation only. Both [build 148 packages and digests](#local-build-148) remain in the ignored `dist/` directory. Builds 149–153 were experiments. No changes to [the public build 90 release](#delivery-verification--101-build-90). No push, CI run, physical installation, real account or social action for this pass.

**Final checks.** On the Apple Silicon host, ran `sh docker/check.sh` after the simulator trials. Locked install, strict application type gate and formatting passed. Docker reported 14 + 109 + 38 tests passed, zero failures and zero skips. It reported the existing 44 vendor declaration diagnostics and deprecated type package. The SDK package scan still reports missing RN-83 compatibility entries for W3C Media and AsyncStorage. Both target builds passed the separate VPT and ABI checks. Rechecked the SHA-256 sidecars for both targets on 117, 140, 143 and 148, the local Markdown references and `git diff --check`. No test counters or residency probes in product code. Only AArch64 was run. The ARMv7 artifacts are build checks only.

**Local replay.** On this workstation, see `dist/memory-study-148/README.md`. From that directory run `shasum -a 256 -c SHA256SUMS` and `python3 -B replay.py`. The offline data covers the three sustained HLS profiles, two seek profiles, four SVG profiles and qualified page transitions. The local decoder independently reproduced all selected per-visit records on both original captures and rejected 80 deliberately corrupted inputs. The two source patches and native binding regeneration reproduced the full input trees for 151 and 152 byte for byte from the 148 source. Keep the patches in separate simulator archives. No SDKs, signed links, identifiers, raw logs or screenshots in the replay directory. Confirmed the simulator stopped and disconnected, closed the local Appium and media helpers and removed the temporary profiles, generated media and diagnostic workspaces. Left the shared SDK and existing installation profiles alone.

**Open issue.** [Long HLS playback](#build-148-sustained-hls), [a short public live session](#build-148-public-live-return) and [three seek exits](#build-148-and-143-seek-preview-comparison) still exceeded 150 MB. [Repeated exits](#page-residency-after-updateend) leave many resident positions in secondary heaps even when allocator accounting places them within free blocks. The phase is better localized, but the exact allocating stack and reclaimable amount remain unknown. Deleting inactive overlays, smaller writes, shorter live buffers and more collection did not reliably solve it. There is no demonstrated app-owned buffer that would justify a [C++, Go or Rust rewrite](../Architecture.md#language-choice-for-memory-work).

**Next useful evidence.** If a supported allocation profiler becomes available, trace the first media response through the first large append, its updateend and the next few seconds. Match allocation and release stacks with the selected page intervals on the same fixture. Compare with the [download-only control](#downloads-without-a-media-element). Keep the requested stream quality and separate playback behavior from diagnostic delays. Recheck the uninstrumented package in both orders before changing the product. Retain the existing allocator policy and leave hardware testing pending explicit authorization.

## Release 1.0.2 build 154

**2026-12-31.** [Release files](https://github.com/yichuan-huang/bilibili-vega/releases/tag/v1.0.2) · [All changes since 1.0.1](https://github.com/yichuan-huang/bilibili-vega/compare/v1.0.1...v1.0.2). The previous public release is [1.0.1 build 90](#delivery-verification--101-build-90). Builds 117, 140, 143 and 148 were internal test builds. None of the 149–153 experiments are part of this release.

**Source and build.** Used `git archive` at [`ca0d686a7684ac981e9709bae951f247270d0b99`](https://github.com/yichuan-huang/bilibili-vega/commit/ca0d686a7684ac981e9709bae951f247270d0b99). Relative to the [build 148 source](#local-build-148), the only changes outside Markdown are the version in the manifest and npm metadata and the Docker default build number. The package ID and dependency tree are unchanged. The release tag includes the subsequent verification notes. Host macOS 27.3 on Apple Silicon with Docker Engine 29.9.3 and Compose 5.7.1. The pinned linux/amd64 build used Vega SDK 2.0.15159 and Shaka 4.16.13-r1.2. Built the two targets in sequence.

```sh
sh docker/check.sh
node --require ./tools/register.cjs --test tools/mp4-seeks.test.cjs
docker compose run --build --rm -T build sh docker/build.sh
docker compose run --build --rm -T -e VEGA_TARGET=aarch64 build sh docker/build.sh
```

| Package | Bytes | SHA-256 |
| --- | ---: | --- |
| `bilibili-vega-1.0.2-154-armv7.vpkg` | 2,301,229 | `c592b2c4420acb994f0663f83f485e7ce09f4a9aa2e7472236322ef0cade3378` |
| `bilibili-vega-1.0.2-154-aarch64.vpkg` | 2,336,857 | `4a2fa40628f10d51d5a991f69e864033075833de95279fbd0243d50b81534a45` |

- **Offline checks.** The first run at `7ccb511` caught the old package names in the installation guides. Updated both READMEs and reran the entire suite. All 14 + 109 + 38 tests passed with no skips. Prettier and strict application types passed with 44 known vendor declaration diagnostics. The three additional MP4 seek tests passed on Node 24.24.0 with FFmpeg 8.0. Rechecked the local [memory study](#build-148-handoff) file hashes and replayed the aggregate comparisons.
- **Package checks.** Both builds passed third-party VPT validation, manifest and ABI checks, native module registration, license checks and verification of all 16 SHA-384 entries. The SDK still reports missing RN-83 compatibility entries for W3C Media and AsyncStorage. It also reported that it would autolink after a lockfile comparison was unavailable and that a bundle assets glob was empty. The required assets, modules and FastImage alias are present. The host SDK independently validated and unpacked each package. Checked the relative link, scanned all 20 entries per target for diagnostic and test markers and rechecked the SHA-256 sidecars after copying the four files into the ignored local output directory.
- **Comparison with 148.** In both unpacked Metro bundles, 61 of 117 module IDs changed. Substituting the matching IDs at definitions and references and the one npm version string reproduced each new JavaScript bundle byte for byte. Hermes bytecode and the rebuilt native app libraries differ. The printable strings of at least 12 bytes in each app library match after normalizing the temporary compilation directory. The FastImage library, notices and image assets match exactly.
- **Simulator.** Ran `sh tools/simulator.sh "$release_dir/bilibili-vega-1.0.2-154-aarch64.vpkg"` with `VEGA_CLI` set to the host SDK and `VVD_PATH` set to a fresh copy of the TV image root, using the identical package from the isolated output directory. The first setup selected the parent directory, which lacked `vmtools`. Creation stopped before installation. With `image_files` and `vmtools` directly under the selected root and an empty `instances` directory, the second run confirmed an absent app, installed build 154 and launched it. Both process checks passed, immediately after launch and ten seconds later. The temporary simulator stopped and disconnected.
- **Scope.** ARMv7 passed package inspection only. No physical installation, upgrade test, real account or social write. Playback and memory figures below come from the uninstrumented AArch64 build 148. No new half-hour test on 154. Keep SDK files, generated player sources, debug packages, local replay files and raw logs out of the public downloads.

### Remaining memory work

The [same 30-minute local HLS test](#build-148-sustained-hls) ended at **161.79 MB** of main-process PSS 58 seconds after Home, down 11.06 MB from 117 and still 11.79 MB above the 150 MB target. The process was already above target after three short casts. The [public live check](#build-148-public-live-return) reached 154.41 MB and resumed in 2.003 s. The [three DASH exits](#build-148-and-143-seek-preview-comparison) reached 153.64–179.69 MB after 15 seconds on Home. One later picture pair per build was unavailable. The simulator results do not establish how often Vega will end the process on a TV.

1. Trace native allocation and release stacks from the first media response through the first large `SourceBuffer` append, its `updateend` event and the next few seconds when a supported profiler is available. [Diagnostic 152](#page-residency-after-updateend) located most newly resident page positions in this interval. The observed overlap with free heap space leaves the allocating function and reclaimable amount unresolved.
2. Repeat with [downloads alone](#downloads-without-a-media-element). Compare any proposed change in both orders without probes. Keep the same media, picture checks, return timings and PSS sampling points. Retain the current [TypeScript and C++ split](../Architecture.md#language-choice-for-memory-work), danmaku and live chat unless a measured hotspot justifies a change.
3. Once physical testing is authorized, measure actual background accounting, process survival and return latency on the third-generation Fire TV Stick 4K. Verify automatic live return and confirmation before on-demand resume.

## Viewer profile and web quality

**2026-12-31, local work on `perf/viewer-quality`.** The starting point was `0b0882fb30bebacd958809e44cefff6a1e07753a`, matching `origin/main` and 1.0.2. Fetched the user remote and read-only upstream separately. The upstream reference remained `425a121`. No physical device, account login, social writes or public release in this round. The host used macOS arm64, Node 24.24.0, npm 11.21.3 and Python 3.9.6. Docker used the pinned Node 22 check image and linux/amd64 release builder. Simulator runs used Vega SDK 2.0.15159, AArch64 TV guests, Appium 3.9.1 and the Vega driver 4.0.4.

### Response-based quality and build profiles

- `daef1d3` uses the current web response for the quality menu. Five offer tests and two integration tests cover mixed encodings, invalid ranges, unfamiliar and duplicate tiers, PGC, single-stream fallback, stale preferences and actual selection. After 95 seconds of simulated progress a preference missing from a new room had caused no upgrade requests. Existing tests cover restoring an offered tier after a temporary downgrade.
- For three successful anonymous web play responses, each video described five tiers. One started with high-bitrate 1080P and two with 1080P60. Each delivered six video representations covering only 480P and 360P. One top-level response said 720P. Asking for 480P on the first title retained both delivered IDs. A fourth request returned service code −404. Two guest live responses each had eight global labels and three offered AVC HLS tiers. These are checks of the web playback service with guest access. Logged-in and premium browser parity remain unverified.
- `f6a4cd0` isolates the optional modules at build time. Four viewer tests cover the staged entry and registrations, saved settings, guest controls, live return, DASH and subtitles. The test for live return uses a real suspended-room record after an initial fixture used an unsupported room deep link. `fb9a9fc` updates the app's privacy text and generated page. `39d457a` keeps the XML parser available for the media player. The revised verifier also accepted all 16 entries in the published AArch64 154 package using the matching generated license notices.
- On the starting revision `sh docker/check.sh` passed 14 + 109 + 38 tests. After the profile change the same command passed 19 + 111 + 38 full tests and four viewer tests, with zero failures and skips. Both application type checks accepted exactly 44 known vendor diagnostics. Host checks used `npm run typecheck`, `npm run format:check`, `npm test`, `npm run test:client`, `npm run test:soak` and `npm run test:viewer`. A scratch copy using a symlink to the host's dependencies produced different diagnostic paths. The Docker checks used fresh installs in the staged directory and the unchanged allowlist.

### Private removal controls

Each private AArch64 build used a fresh `git archive` of `0b0882f` with the same [local HLS room fixture](simulator.md#compare-the-viewer-and-full-profiles). Built in sequence with `docker compose run --build --rm -T -e BUILD_NUMBER=N -e VEGA_TARGET=aarch64 build sh docker/build.sh`. The builder checked application types, VPT, ABI, package contents and SHA-256 sidecars. The controls remove code in throwaway copies to isolate cost independently of the new player menu and build profiles. Neither overlays nor chat were enabled during playback. The full and middle controls kept the foreground receiver available.

| Control | Private build | Removal | Bytes | SHA-256 |
| --- | ---: | --- | ---: | --- |
| A | 155 | None | 2338245 | `3901b395b4c402d29e171da86536bebcff8d4ed610e7f03a1111527e71b62f52` |
| B | 156 | Danmaku, masks, live chat and SVG | 2217674 | `a2e704e28f320a21afbaad82e9cc220aa9e49326faf2d9567e883b5caad1b44f` |
| C | 157 | B plus cast receiver, native Cast and MP4Box relay | 2000703 | `1a4f03b0f5f0a072d19a8a5faf9ac60b971e9696042af60ec819e66114295078` |

Used fresh guests in A, B, C, C, B, A order. Each run had a 60-second window, six 12-second warm windows, eight picture pairs, six Home events and a final Back. Pressing Up, Right and OK checked the first and last quality menus. PSS and USS below are for the main process in decimal MB, converted from KiB. Start and return times include automation and stop at the first of two consecutive complete media flag readings. They do not measure the time to a decoded frame or audible sound.

Two exploratory launches before timing established the guest lifetime and the need to reset the playlist only between plays. An initial reverse-order C launch lacked a complete six-card focus snapshot before playback. Repeated in a fresh guest, waiting for all six cards and focus together. This did not change any timed observation. The repeat then needed extra initializations on visits 5, 6 and 7. Those observations are included below.

| Pass | Before play | Playback median / peak | Sixth Home +58 s PSS / USS | Warm return median / max (s) | Full flags | Moving pairs |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| A1 | 96.57 | 172.87 / 189.31 | 157.04 / 127.25 | 0.536 / 0.553 | 132/132 | 8/8 |
| B1 | 90.41 | 168.50 / 186.79 | 151.59 / 122.15 | 0.561 / 1.825 | 132/132 | 8/8 |
| C1 | 89.61 | 169.37 / 184.60 | 153.30 / 123.74 | 0.607 / 0.805 | 132/132 | 8/8 |
| C2 repeat | 90.99 | 169.90 / 192.81 | 160.39 / 130.42 | 1.028 / 2.566 | 111/132 | 8/8 |
| B2 | 87.92 | 162.12 / 186.21 | 151.11 / 123.42 | 0.584 / 1.768 | 132/132 | 8/8 |
| A2 | 97.05 | 173.90 / 196.69 | 162.34 / 132.44 | 0.575 / 1.741 | 132/132 | 8/8 |

All 36 warm launches kept the original process. All six final Back actions restored the first card with no active media flags. Swap PSS and DRM readings were zero. On C2, the partial flag counts were 8, 8 and 5, each with a second initialization fetch. Home after visit five took 5.988 s to reach the first background reading with zero flags. All other runs stayed below 1.4 s for this check. The early picture pairs in C2 do not rule out later freezes. The available logs did not establish a cause.

**Interpretation.** B finished 5.46 and 11.23 MB below A. For the 12 matched visits at Home +10 s the median reduction was 7.03 MB. At the final +58 s point the two-run means were 159.69 MB (A), 151.35 MB (B) and 156.84 MB (C). A and B were already 7.64 MB apart before playback. Average growth since the initial reading was 62.88, 62.18 and 66.54 MB respectively. Removing overlay support saved baseline space and did little to the retained growth. Removing casting made the private package 14.44% smaller than A. A further runtime saving over B was not reproducible. C2 handled extra media requests. Do not infer a causal regression from two runs. No profile consistently met the 150 MB goal.

The local ignored directory `dist/viewer-study/` has numeric input and a replay. Run `shasum -a 256 -c SHA256SUMS` and `python3 -B replay.py` there. The procedure above can be used without those local files.

### From private controls to an installable viewer

The viewer entry is selected in a temporary build tree. `fb9a9fc` updates the privacy notice in the app and the repository. `39d457a` retains the XML parser for Shaka DASH manifests. A first attempt at AArch64 159 passed SDK ABI validation but the project verifier rejected the SVG registration. The installed module was still being scanned despite removal from the staged manifest and dependencies. The failed package was never installed or distributed. `49a9c772e195e8e8e95c8247d9409620f4bc2352` excludes that installed module only after generating notices and checking types in the disposable tree.

The replacement 159 passed the package checks. AArch64 viewer, 2,022,937 bytes, SHA-256 `40f155ee0bc4508b8d5e0851e7a9b299a67e3a29c3b5453a1a287a200316ec13`. The unpacked app had 16 entries, 2,143,309 bytes of Hermes code and an 847,296-byte `libbilimemory.so`. No test room, casting registration, SVG dependency or timed overlay implementation was present. This package is a measurement point before the live switching fix.

### Retaining the live decoder on a same-tier response

In a fresh guest on 159, Popular → Live → Search → CS2 led to a public CS2 stream. The first stable set of audio, video and media flags took 4.036 s from OK. The menu showed Auto, Original, Blu-ray and Full HD (the room label, not a pixel measurement). The service returned Full HD on line 1/2 for Original and Blu-ray as well. The app reinitialized on each of those selections and on switching back to Auto. Four initialization events included the initial play. The first three observed focus transitions took 324, 343 and 322 ms including the driver and UI tree round trip. No user login or social action was involved.

`7aab6f03bb502a64c8b33566d21341aa8ccba532` checks the live response before tearing down the decoder. Eight new regressions failed against 159 before the change. They cover unchanged delivery, automatic recovery, pause, a real tier change, late replies after Back or another choice, timeouts, failures and manual priority over automatic recovery. A ninth check reproduced a request still active during synchronous Home. A tenth protects backup-line history and the last real media progress time. The host passed strict type checking (44 pinned vendor diagnostics), formatting and 19 + 121 + 38 + 4 tests.

### Guest CS2 and video on viewer 159

The simulator used an AArch64 release build and a new guest profile. Media state comes from Vega's resource manager. A complete sample has foreground, audio playback, video playback and media playback together. Moving pairs compare the center of a frame at seconds 3 and 5 of each minute. A static pair can reflect program content or a freeze. The test does not measure audible quality or every presented frame. All memory values below use the app's main process PSS in decimal MB, converting KiB by 0.001024. Process identity was checked locally throughout.

- **CS2 HLS.** Following the final Auto choice, 1,791/1,800 one-second observations were complete. The nine partial observations occurred at seconds 2–7, 10, 12 and 13. The first picture pair was unchanged. The media clock resumed and 27/30 sampled pairs changed overall. Median PSS was 189.14 MB and peak PSS was 194.68 MB. Five-minute medians were 188.95, 188.10, 189.11, 189.14, 189.16 and 189.16 MB. This is stable after startup in one session.
- **Home and return.** The first observed background sample with no media flags was at 1.37 s. At +10 s and +58 s, PSS was 162.68 and 162.66 MB. USS at +58 s was 135.67 MB. The live stream automatically returned on line 2/2 in 3.253 s, with 15/15 complete samples and two moving pairs. Back restored the focused CS2 search result and cleared the media flags.
- **Video.** An anonymous 4:39 Popular item started in 3.229 s at 852 × 480 using DASH. The menu offered Auto, 480P and 360P. High-bitrate 1080P, 1080P and 720P appeared as unavailable. Right twice and OK selected 640 × 360. Both focus moves were observed in 337 and 332 ms. Right and OK moved the clock from 25 to 35 s. Pause held it at 45 s and playback continued.
- **Video return.** Over 60 seconds after seeking and resuming, all 60 readings were complete. Median/peak PSS was 195.56/196.44 MB. The sampled pair moved. Home cleared all flags by the 1.38 s observation, with 170.24 MB at +10 s and 170.21 MB at +58 s (143.03 MB USS). This guest had already played 30 minutes of live video. Returning to the foreground showed Continue Watching and zero media flags. Only confirmation started playback. Flags returned after 2.572 s, with a moving picture at 360P and progress near the saved point. Back restored the original card and cleared playback.

### Viewer switching build checks

`sh docker/check.sh` passed on the source of `7aab6f0`. Strict type checks passed for both configurations with 44 known vendor diagnostics each. Formatting and all 182 tests passed (19 unit, 121 client, 38 soak, 4 staged viewer), with no failures or skips. The starting revision passed 161 tests. These are local results.

### Same-room guest switching on viewer 161

On a fresh simulator the search returned the same CS2 card label. Local matching used a temporary salted comparison without exposing any title. This matches the visible card, not the exact live frames or CDN conditions. Initial startup took 3.141 s. The same three selections (Original, Blu-ray, Auto) all returned the same current tier and kept line 1/2. The extra initialization count fell from three to zero. The on-screen clock advanced and the new preference was visible after each OK. The top navigation focus transitions took 336, 329 and 343 ms.

Of the first 575 one-second readings, 574 had full media flags. The exception at second 409 recovered on the next sample. Ten of ten picture pairs changed. Median/peak PSS was 177.89/180.73 MB. At second 575 a terminal interval began. After 38 consecutive partial observations the UI reported the room offline. Retry repeated that message and a new search no longer showed the same card in the visible results. Back restored focus on the way out. Retain this interrupted trace separately. It provides neither a 30-minute result nor a background measurement.

The same guest then opened the same 4:39 Popular video. A first stable sample pair took 3.318 s. It offered the same two delivered tiers and three unavailable tiers. Right took 316 and 328 ms to reach the next two buttons. A successful switch changed 852 × 480 to 640 × 360, followed by a forward jump and pause/resume. All 60 readings were complete and the picture pair changed. Median/peak PSS was 191.39/194.19 MB. Home cleared flags by the 1.38 s observation. PSS was 165.70 MB at +10 s and 165.67 MB at +58 s (138.84 MB USS). The foreground prompt had no media flags until OK. Playback resumed in 2.310 s at the saved tier, and Back returned focus to the same item. Prior live durations differed, so the 4.54 MB difference at +58 s is descriptive.

### Live AV1 decoder failure and recovery

A different CS2 result in a fresh 161 guest started in 2.310 s. It delivered the same lower tier for Auto and Original. Selecting Blu-ray twice in separate attempts interrupted playback both times. Each attempt lost full flags for 31/32 quarter-second readings over eight seconds, exhausting that check before the player recovered. The first recovery used about 22 seconds. Auto itself returned the same tier without a restart. Do not count either aborted run as a long-play pass.

A separate guest web query matched both visible card fields locally. The web source offered IDs 10000, 400 and 250. With a request for 400, AVC and HEVC returned 250, while fMP4 AV1 returned 400. Both AV1 playlists responded with HTTP 200, as did both AVC and HEVC playlists. A bounded read of the initialization and media segment on the first AVC and AV1 routes returned HTTP 206 in each case. These were availability checks only. No media, titles or addresses are in the saved results.

Two private diagnostics used AArch64 viewer archives from `7aab6f0` with temporary stage counters. The additional instrumentation is absent from the deliverables.

| Build | Check | Bytes | SHA-256 |
| --- | --- | ---: | --- |
| 164 | Selection, media stages and numeric error codes | 2026968 | `5d976745ed0e3e111e29951b45d9a37b7bc459d8d52d4c986568f4a83b641c72` |
| 165 | Same instrumentation plus a capability check | 2028850 | `f75e39ece4836ce7b837e6135f994a524781bab0657c8d066ba5ec57196c892e` |

- **164.** The same room began on AVC 250. On Blu-ray the player had ready state 3 and was neither seeking nor ended. The exact AV1 400 response triggered one real decoder change. The AV1 load resolved after receiving initialization and media data. The native player reported error 3 followed by Shaka event 3016. Recovery then tried both TS AVC 250 lines and received timeout code 1003 on each. Fresh fMP4 AVC 250 on line one restored playback, 24.28 s after the choice. This confirms a specific decode and recovery failure on the simulator. It does not establish a general AV1 limitation on hardware.
- **165.** The [Vega media capability API](https://developer.amazon.com/docs/vega/2.0/media-capabilities) and the MIME check both reported support for AVC, HEVC and two AV1 profile strings at 720p30 and 1080p60. The diagnostic used 2.5 and 6 Mbps respectively. All eight combinations returned false for both smooth and power-efficient playback. The bundled SDK marks power efficiency when a matching decoder is hardware-backed. A MIME check alone was insufficient for this room.
- **Fixes.** `b1255e359e770e8511fed8d57512c9e74f0d1a5e` retries the previous working tier, format and host with a fresh response. Two tests first reproduced a TS detour and a stale route after 30 seconds on an intermediate tier. `0e599f6ac80902c30f1d3b8707e52ca9f5f5731b` ranks AV1 behind available alternatives when acceleration cannot be confirmed. A new test covers a known accelerated decoder, software fallback, HEVC at the requested tier, AV1-only playback, query failure, timeout and request counts. It exercises the selector and uses no real media. The initial unguarded selection failed this test. `sh docker/check.sh` passed 19 + 124 + 38 + 4 tests with no failures or skips, formatting and both strict type checks (44 known vendor diagnostics each).

### Public playback on viewer 166

Built the unmodified AArch64 viewer from `0e599f6`. The unpacked Hermes bundle has none of the diagnostic stages or local room fixtures. The fresh guest matched the same second room by both card fields. A fresh anonymous query still returned 400 on AV1 only. Initial startup took 2.623 s. Selecting Blu-ray kept the healthy player on 250 with both the 400 preference and 250 delivery visible. In the first eight seconds all 32 quarter-second readings were complete, compared with 1/32 on each of the two attempts on 161. The center crop changed. A further 20-second window spanning the first automatic recovery check had 80/80 complete readings. Only the original initialization was present.

There was a separate interruption after selecting Original. Fifteen of 32 readings were partial, with a moving pair and no new initialization during the eight-second sample. The test paused before dispatching its next choice because the readiness check failed. The app then moved to line 2/2 automatically. The available observations do not establish the cause. Blu-ray on that line kept the player, and Auto had 32/32 full readings, a moving pair and no restart. The sustained window below starts after that recovery. The earlier interruption remains part of the overall result.

**Thirty minutes of guest CS2 on the second line.** Of 1,800 scheduled one-second readings, 1,785 were complete. The other 15 occurred at seconds 858–860, 862–863, 997–998, 1002–1003, 1743–1744, 1765–1766 and 1768–1769. The longest consecutive run was three. Readbacks at seconds 845–847 ran 1.69, 2.65 and 1.75 s late. The observations in the partial runs were separate from those late reads. All 30 sampled picture pairs changed. There was no additional initialization during this half-hour. PSS median/peak was 187.50/199.12 MB. Five-minute medians were 181.40, 181.94, 182.29, 192.51, 192.55 and 192.58 MB.

| Windows in seconds, inclusive | PSS medians before → after (MB) | USS medians before → after (MB) |
| --- | ---: | ---: |
| 825–854 and 867–896 | 182.41 → 187.49 | 155.55 → 160.62 |
| 965–994 and 1007–1036 | 187.64 → 192.51 | 160.78 → 165.65 |
| 1745–1762 and 1772–1799 | 192.71 → 199.12 | 165.85 → 172.26 |

Each interval with a step in private memory coincided with incomplete flags and subsequent playing events. The observations cannot identify an allocator or prove a leak. The last pair of windows is shorter because the run ended. Swap PSS and DRM were zero. The first background observation with zero media flags was at 1.37 s. At +10 and +58 s PSS was 161.31 and 161.29 MB respectively, with 134.47 MB USS at +58 s. This is 11.29 MB over the 150 MB goal. The warm return took 2.043 s, retaining line 2/2 and the process. There were 14/15 complete samples (second 13 had two flags), with two moving pairs. Back restored the same card and cleared playback.

The 159 and 166 half-hours had different broadcasts, network conditions and prior decoder lifetimes. Differences in background PSS and return time across those two runs are descriptive. No claim of a repeatable saving can be made from the public runs.

**Video after the half-hour on 166.** Matched the same 4:39 video on the second card. Its 480P DASH stream started in 2.310 s, with three higher unavailable tiers. The first two Right movements took 340 and 324 ms. Selecting 360P changed the video from 852 × 480 to 640 × 360. Seek advanced the clock, pause held it at 40 s and OK continued playback. Sixty of 60 one-second readings were complete, with a changing picture pair and median/peak PSS of 191.51/192.89 MB. Home cleared the flags by 1.37 s. PSS reached 167.45 MB at +10 s and 167.42 MB at +58 s (140.53 MB USS). The return prompt waited for OK, then playback resumed in 3.203 s with a moving 360P image. Back returned focus to the original video. On the first catalog read the audio and video flags were gone, but the general media flag remained. A separate check follows.

**Back timing check.** A fresh guest opened the same video three times at the default 480P setting. Each time a pair of moving pictures preceded Back. The first complete observation with zero flags was at 1.365, 0.186 and 1.366 s respectively. The first and third visits still had only the general media flag at the 0.91–0.92 s observation. All flags stayed clear through ten seconds, with the same process and focused card. Foreground catalog PSS at ten seconds was 153.25, 156.82 and 160.53 MB. These are foreground observations. They show residual growth even when the flags clear.

### Controlled tier changes and repeated returns

Built two local AArch64 viewer controls with identical isolated room fixtures from separate archived trees. The earlier source has the higher diagnostic build number because the pre-change package was rebuilt after measuring public streams. No public package includes a test stream.

| Source | Diagnostic build | Bytes | SHA-256 |
| --- | ---: | ---: | --- |
| `49a9c77` before switching changes | 169 | 2022534 | `fda5f9c1e72fa19cdf126ff54a316b5055541dfdf36e832341e4d0a544586411` |
| `0e599f6` after switching changes | 168 | 2027605 | `8882c492c9d226f6c33a2a167fe260ea57c4fcf30a1e7c2f554da9ea5a994a08` |

On the same local rolling 1080p60 playlist, alternate Original and Auto six times after startup. These choices return the same quality ID. Run before, after, after, before with a new guest each time. Each eight-second window has 32 resource readings and one picture pair. Sample Home separately through +58 seconds. Both the event stream and the host initialization request counts include initial playback. The counts agreed in all four trials.

| Run | PSS before choices (MB) | PSS during choices, median / peak (MB) | Total initializations | Full flags | Moving pairs | Home +58 s PSS / USS (MB) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Before 1 | 161.87 | 171.65 / 190.40 | 7 | 157/192 | 6/6 | 157.32 / 127.90 |
| After 1 | 157.97 | 164.58 / 168.61 | 1 | 192/192 | 6/6 | 142.80 / 115.09 |
| After 2 | 159.09 | 165.53 / 169.37 | 1 | 192/192 | 6/6 | 140.29 / 111.07 |
| Before 2 | 161.68 | 177.51 / 190.10 | 7 | 163/192 | 6/6 | 165.52 / 136.39 |

The two-run mean at +58 s fell from 161.42 to 141.55 MB. The unrounded difference was 19.88 MB, with 14.52 and 25.23 MB reductions in the matched runs. The initial PSS already differed by 3.24 MB on average. The change relative to that reading differed by 16.63 MB. Full media observations went from 320/384 to 384/384. The sample size is two per version and covers repeated requests returning the same tier. It establishes neither a general 19.88 MB saving nor compliance on other workloads.

In a separate 168 guest, selecting a lower ID and then Auto caused exactly two additional startups and the expected current and selected labels. This source uses the same encoded bytes under distinct URLs. Both picture pairs changed. The two real restarts yielded 54/64 full readings, 141.82 MB PSS and 116.77 MB USS at +58 s. There is a visible cost to a real source change. The real guest DASH change above exercises different pixel dimensions.

**Twelve warm returns on 168.** From a fresh guest, one minute of playback followed by twelve 12-second windows produced 204/204 complete readings and 27/27 moving pairs. Every playback fetched exactly one initialization segment. The missing flags in the earlier C2 control did not recur here. Median/peak playback PSS was 179.35/196.92 MB. Warm delay median/max was 0.532/1.929 s across 12 returns, using the first of two complete resource observations. This measures media flags, separately from subsequent motion checks. All Home actions were observed clear by 1.37 s. The final Back restored the first card with no media flags at ten seconds.

PSS before opening the first room was 92.71 MB. At Home +10 s the 12 readings were 142.02, 143.14, 146.86, 150.12, 155.93, 159.28, 162.16, 159.94, 165.77, 168.28, 164.30 and 164.92 MB. The longer Home windows at visits six and twelve ended at 159.25/129.23 and 164.90/134.90 MB PSS/USS after 58 s. This exceeds the target despite clean media state. Repeated decoder lifetimes remain an optimization target.

### Local delivery pauses

Used two fresh 168 guests and the [same playlist with three controlled delivery pauses](simulator.md#compare-the-viewer-and-full-profiles). Each 150-second run fetched one initialization segment, with four changing picture pairs. Only media segments were delayed. The held requests in the three ten-second intervals numbered 1, 1 and 2. The control had no holds.

| Condition | Full flags | PSS medians in four playback windows (MB) | Peak PSS (MB) | Home +58 s PSS / USS (MB) |
| --- | ---: | --- | ---: | ---: |
| Continuous | 150/150 | 160.91, 166.50, 165.18, 162.33 | 168.15 | 137.38 / 108.74 |
| Delayed media | 144/150 | 159.70, 163.82, 170.24, 171.48 | 171.73 | 135.96 / 108.26 |

The delay run had partial flags at seconds 36–39 and 78–79. The third delay did not produce a partial reading. Private memory rose during playback in the delay run, but no larger retained footprint was observed at Home +58 s. One pair of short trials cannot establish the cause of the growth in the public session. Repeated exits are a more promising next comparison.

### Same nominal viewing time with and without Home

Compare the first twelve visits of the 168 return test through the twelfth Home with one more fresh guest playing continuously. Use the same 12 windows, four-second settling intervals and menu checks. This is about 240 seconds of scheduled foreground time in both runs. Exclude the last warm window that ended with Back. The repeated run starts a fresh playlist clock for each visit, while the continuous run advances without interruption.

| Run | Initial PSS | Playback PSS median / peak | Init / media segment requests | Complete samples | Moving pairs | Last Home +58 s PSS / USS |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Continuous | 89.85 | 167.66 / 171.94 | 1 / 124 | 192/192 | 25/25 | 138.79 / 109.05 |
| Twelve visits | 92.71 | 176.86 / 196.24 | 12 / 168 | 192/192 | 25/25 | 164.90 / 134.90 |

The PSS difference at +58 s was **26.11 MB**. Relative to the initial readings, growth differed by 23.25 MB. This comparison covers one run of each kind. The repeated guest spent extra time in the background and fetched 44 additional media segments, so the comparison cannot isolate the effect of decoder count from buffering, downloads or lifecycle transitions.

### Memory engineering decision

Keep the existing C++ `BiliMemory` helper in both editions. The largest repeatable improvement here came from keeping a working decoder alive during a same-tier request. The [removal comparison](#private-removal-controls) suggests that deleting optional code mostly changes the initial footprint. The [earlier residency study](#page-residency-after-updateend) found retained pages near estimated free blocks in native heaps. It did not attribute those pages to an app-owned buffer. Neither an additional C++ wrapper, a Go runtime nor a Rust module would by itself control the allocation and teardown policies of the existing media stack. No new runtime was added. No comparative native rewrite was tested.

Next, reverse the test order, add a control with the same number of media downloads and separate repeated attachment from repeated Home events. Keep the route and encoded media fixed. Gather native allocation and release stacks at the first large SourceBuffer append and across the later teardown intervals if the target supports them. Check whether resident private pages follow the number of decoder lifetimes. Test an isolated native change only after identifying an app-owned buffer, then rerun without probes in both orders with the same picture and recovery checks. Hardware validation still requires separate authorization.

### Local packages 166 and 167

From `0e599f6ac80902c30f1d3b8707e52ca9f5f5731b`, used a new `git archive` per target with no local patches. The version string stays 1.0.2. Use `docker compose run --build --rm -T -e BUILD_NUMBER=167 build sh docker/build.sh` for full ARMv7. Replace `-e BUILD_NUMBER=167` with `-e VEGA_PROFILE=viewer -e BUILD_NUMBER=166` for the viewer. For either simulator build add `-e VEGA_TARGET=aarch64` before the service name. Build serially. The compatible release SDK is 2.0.15159 with React Native Vega 0.83, Node 22 in Docker and Amazon Shaka 4.16.13-r1.2.

| Package | VPKG bytes | Hermes bytes | Native library bytes | SHA-256 |
| --- | ---: | ---: | ---: | --- |
| `bilibili-vega-viewer-1.0.2-166-armv7.vpkg` | 1990007 | 2148473 | 653288 | `a66148e5cbee24c17112c514d6ca52ebdcdedf10a9cfa79071a81d8e528d8db0` |
| `bilibili-vega-viewer-1.0.2-166-aarch64.vpkg` | 2026294 | 2148473 | 847296 | `360d282b22038aa8e7009a0b2103193a4867bff22c4c0e91c4f064f5d674df7e` |
| `bilibili-vega-1.0.2-167-armv7.vpkg` | 2311172 | 2556205 | 719920 | `9dd37dd9b25eef896f97d4d5d899d6c4d9ed72ef4a27e4a6f8642dda6f6881f8` |
| `bilibili-vega-1.0.2-167-aarch64.vpkg` | 2346442 | 2556205 | 942256 | `07358846b23ea568a56c199a79889bfdd59f9be4ff225a5c985f74f93aff5889` |

VPT third-party validation, manifest and ABI checks, the project verifier, unpacking and SHA-256 checks passed on all four archives. Each contains 16 entries. Both viewer packages include the memory-only native library. Both full packages retain Cast, SVG and the timed overlay implementation. The viewer removes 321,165 bytes (13.90%) on ARMv7 and 320,148 bytes (13.64%) on AArch64. Both profiles retain the XML parser and public playback routes. Checked the unpacked Hermes bundles for diagnostic markers and fixture addresses. None were present.

The SDK dependency scanner still reported version metadata mismatches for Async Storage 2.1.9000000000-rn-83 and W3C Media 2.3.4-rn-83. It also warned about module lineage for Cookies and React Native Kepler. The builds completed with the pinned dependencies and passed independent package validation. No vendor files or check thresholds were changed to hide those messages.

The full AArch64 package also launched on a fresh simulator. Its home page exposed casting and its guest video controls included timed comments. Three visits to the same public item each showed movement and restored the original card. All media flags were clear by 0.185, 1.357 and 0.192 s after Back and stayed clear through ten seconds. Foreground catalog PSS at +10 s was 152.16, 156.28 and 161.44 MB. No sender connected for this check.

### Local handoff

The [viewer and quality work](#viewer-profile-and-web-quality) was first checked on `perf/viewer-quality`. Its packages and checksums are in the ignored `dist/` directory. Viewer 166 and full 167 use the same source and app ID. This checkpoint did not publish, tag, install on hardware or replace an existing installation. See [repeated live exits](#repeated-live-exits) for the next round.

The anonymous inputs, their checksums and two offline analysis scripts remain in `dist/viewer-study/`. From there, run `shasum -a 256 -c SHA256SUMS`, `python3 -B replay.py` and `python3 -B playback.py`. All 26 listed files verified, including the local procedure. The SHA-256 of `SHA256SUMS` is `49d09c27f30c4e5488fc6a9059018002df8164580c8bc3e507fe46db91adf5f6`. Keep these local. The [simulator procedure](simulator.md#compare-the-viewer-and-full-profiles) covers the setup for another checkout.

All temporary test guests were stopped and disconnected and both local test services exited. The public runs are guest-only. Logged-in and premium web parity, AV1 hardware playback, audible output, actual TV memory accounting and service availability outside the test region remain unverified. The [next controlled comparison](#memory-engineering-decision) should precede a decision about additional native code.

A final local `sh docker/check.sh` passed all 185 tests with no skips or failures, formatting and both strict checks. All 30 local links on added documentation lines resolved. Replayed the anonymous inputs and checked the four local packages against this table and their adjacent checksum files. Removed the isolated workspace containing private builds, temporary service output and comparison tokens. No remote CI was triggered for this local branch.

## Repeated live exits

### Separating the player, downloads, buffering and playback

Used the viewer at `b16372a42341206799fa1efa3309e72ef1e23a1c` in new disposable copies from `git archive`. Environment on 2026-12-31 UTC: Apple Silicon, Vega SDK 2.0.15159 and the AArch64 TV simulator, React Native Vega 0.83 and Amazon Shaka 4.16.13-r1.2. Used `docker compose run --build --rm -T -e VEGA_PROFILE=viewer -e VEGA_TARGET=aarch64 -e BUILD_NUMBER=172 build sh docker/build.sh` with the number varied below. Checked VPT, package contents, ABI, profile and SHA-256. These four **private inputs** contain local media substitutions. Only the first has no measurement code. None are for distribution.

| Build | Change in the private copy | SHA-256 |
| --- | --- | --- |
| 170 | Six synthetic room cards and two local HLS origins | `82049a10609878208bfdbc0ad40bf2d6a3d457e59cfe2203dabc2a53757a942e` |
| 171 | Native process and allocator counters, media events and isolated transfer stages | `ba0ef8330c5f13b9fb5a809e20b6cab03bd75cd094c54de8611c4ff5648d5398` |
| 172 | Release timing, attached buffers, cleanup choices and optional element reuse | `15dd726123c6e2e7b0bdf1d09ed402b07024845e6dcd54d584287f50d00ea93b` |
| 173 | Surface timing variants and an experimental live metadata request | `59cabf8a5996ad214d8f5cd86fa84e76b32f96a408b4c0769b48faef0ecca927` |

Five fresh guests on 172 used the same card, remote commands, media element and return to the library. The last four stages used the same download order, payload and pacing. Each visit downloaded 16,018,375 media bytes plus 1,373 initialization bytes. As on this rolling playlist, fragment 3 was fetched for metadata only. For the last two groups, each visit submitted the initialization and 11 media fragments with a total of 14,696,838 bytes to one SourceBuffer. Both groups completed **72 writes and 72 updateend events** in six visits. Only the last group set the initial playback position and played the stream. The 48 playback flag checks and six changing picture pairs passed. The other groups had zero media flags at all 48 checks each. Every group cleared all flags on exit.

| Most advanced operation | PSS after Back 1 / 6 (MB) | PSS change (MB) | USS change (MB) | Anonymous change (MB) | Allocator bytes in use change (MB) | Home +58 s PSS (MB) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Initialize and retire the player | 108.98 / 111.59 | +2.61 | +2.62 | +2.63 | +2.45 | 111.90 |
| Download only | 113.79 / 116.56 | +2.77 | +2.71 | +2.71 | +2.61 | 116.79 |
| Append only the initialization | 116.43 / 119.46 | +3.03 | +3.08 | +3.09 | +2.70 | 119.72 |
| Append the full data, stay paused | 119.57 / 122.63 | +3.06 | +3.08 | +3.08 | +2.74 | 122.73 |
| Append the same data and play | 133.11 / 150.29 | +17.18 | +17.20 | +16.77 | +3.01 | 150.38 |

PSS and USS come from the main app entry at ten seconds after Back. Home here means leaving that library after the last Back. The allocator and anonymous deltas compare the last native trim samples on visits one and six, including the final Home callback when recorded. The native and external observations are asynchronous. All MB figures use 1,000,000 bytes. The [replay procedure](simulator.md#isolating-repeated-live-exits) defines the timings and data checks.

The difference between playing and paused was **14.11 MB** of growth over visits 1–6. Most of the increase during playback was anonymous. Allocator bytes in use rose only 0.27 MB more than in the paused control. All 12 MediaSource instances in those two groups ended closed with empty source buffer lists. This points to activity associated with starting and rendering the stream. It cannot isolate decoding from audio, timing, surface handling or native allocator retention.

In the never-started control the filtered SDK log reported 24 failed flush operations during exit. The playing control also logged 24 failed flush operations, duration and render timing warnings and 12 failed video sink buffer releases. The latter preceded the app's effect cleanup. We checked the wording during three exits and found six failures to release an `IShareableBuffer`. There were also six pairs of media transform destructor messages. These observations show teardown activity. The messages do not include reliable retained byte counts. Logger suppression can hide messages, so the absence of a specific event cannot establish an object count. No raw logs, content identifiers or media addresses are included.

### Live buffer cleanup controls

In the SDK, a blob assignment can leave the media URL empty while the MediaSource remains attached. Shaka's ordinary URL cleanup can then skip the reset. In three captured callbacks across six standard HLS exits on 171, the SDK still reported one SourceBuffer on an open source after asynchronous native release. JavaScript metadata alone cannot establish that bytes or decoders stayed alive.

- Running the full media reset synchronously after adapter shutdown on 172 left every source closed and empty. All 144 state checks and 12 motion pairs passed. The reset took 135.5 ms at the median and exceeded 1.14 s twice. Back PSS rose from 137.45 to 163.86 MB. Home +58 s reached 163.96 MB.
- Removing the remaining live buffers in reverse after adapter cleanup took 1–12 ms on the observed callbacks. Back PSS still rose from 141.05 to 172.47 MB over the first nine visits. Visits 10–12 involved retries. Only 124/144 playback samples had all flags and 11/12 picture pairs changed. Home +58 s reached 182.27 MB with 163 media transfers across 12 visits. This is a failed playback run and unsuitable for estimating matched savings. It does not identify the reason for the interruptions.
- A separate short comparison exercised Back alone, then Back followed by Right with nominal gaps of 0, 30, 80, 120, 200 and 350 ms after command completion. All 21 trials had moving pictures, restored the expected focus and cleared media flags. Median time from issuing Back to observing the target card, including remote and UI polling latency, was 0.55 s with ordinary release, 0.545 s with buffer removal and 0.549 s with a full reset. A missing tree at two seconds was rechecked for up to 1.2 s before sending the next command. Earlier incomplete calibration runs were excluded. The diagnostic reset still blocked its calling thread.

### Surface and shared memory checks

Tested the timing of `clearSurfaceHandle` around the [Vega surface lifecycle](https://developer.amazon.com/docs/vega/2.0/media-player-select-playback). On 173, a single guest ran eight short controls. The video sink reported release failures on normal exit, immediate detach on Back, pause followed by detach and detach during effect cleanup. It also reported failures after pausing and detaching two seconds before leaving and after performing the synchronous Home cleanup before leaving. Output was not deterministic. The same early detach also completed once without a recorded error. Logged one completed media transform destructor per visit. All 64 flag checks and eight motion pairs passed. Some exits blocked on the native pipeline for about a second.

Repeated the six-visit fixed playing control on 173 with a guard against binding the same handle twice. The last PSS at Home was 150.39 MB versus 150.38 MB without the guard on 172. Nine failed video sink release messages were captured on the second run, with all six transform completions, 48 playback checks and six motion pairs. A new call order or delayed exit based solely on message counts would be difficult to justify.

Added two more private AArch64 builds from the same base and the HLS change in [`51cd836`](https://github.com/yichuan-huang/bilibili-vega/commit/51cd83649c558d3fb4978280a460e1824cd5fa26). Used the same build command and validation as above.

| Build | Extra controls | SHA-256 |
| --- | --- | --- |
| 174 | Descriptor classes, proportional split of memory and configurable shutdown order | `8a2c0a3d306ac7f1a3734b81f348bf5d3d79b713a6cbb7b65f598886657026d8` |
| 175 | Repeat the same transfers on a continuous presentation timeline | `c431ead351080a36486a96a5ee6a2ffe0bd0e6d86600e6be9676154ad7a1322f` |

On 174, ran ordinary HLS with six separate entries. The player made 66 media requests, completed 72 appends including initialization and passed 72/72 flag checks and 6/6 motion pairs. Back PSS at ten seconds grew from 133.90 to 152.87 MB. Home +58 s reached 152.96 MB. Even after eight observed sink errors, every post-trim observation returned to the original three recognizable memory-backed descriptors and 24,300 KiB of combined file lengths. During playback there were 67 such descriptors totaling 273,068 KiB. These figures describe descriptors and logical file lengths. Some can refer to the same storage. They do not measure resident memory.

Shared PSS returned from 16 KiB to zero. The number of open descriptors of all kinds after trim was 62–63. No unreadable descriptors were reported in these samples. Anonymous PSS rose from 58,772 to 76,876 KiB (+18.54 MB), while file PSS moved from 72,008 to 72,423 KiB. The sink warnings warrant investigation, but the exposed descriptors and shared PSS do not show a staircase matching the memory growth.

### Same bytes on one or six players

The [previous comparison](#same-nominal-viewing-time-with-and-without-home) changed both the number of visits and the number of requests. This control kept the transfers equal. Both guests on 175 completed six initialization segment transfers for the same stream, 72 media downloads (96,110,250 bytes) and 72 SourceBuffer appends (88,181,028 bytes including initialization). Every pass played the same synthetic 1080p60 video and audio. One guest kept a single player and a single SourceBuffer. The other used six players and six buffers, with a full Back between visits. Only after the last Back did each guest go Home.

| Observation | Continuous | Six visits |
| --- | ---: | ---: |
| Full media flag samples | 119/119 | 96/96 |
| Moving picture pairs | 10/10 | 6/6 |
| Media transform destructor completions observed | 1 | 6 |
| Failed sink releases observed | 0 | 7 |
| Anonymous PSS at last trim (KiB) | 54,132 | 69,948 |
| File PSS at last trim (KiB) | 76,841 | 76,658 |
| Shared PSS at last trim (KiB) | 0 | 0 |
| Memory-backed descriptors at last trim | 3 | 3 |
| Main PSS at Home +58 s (MB) | 134.21 | 150.13 |
| Main USS at Home +58 s (MB) | 104.47 | 120.57 |

Elapsed playback was about two minutes in each case. A four-second settling period on each entry explains the different sample counts. There were 99 and 84 updateend events respectively because range removal also produces events. Both ended with empty buffer lists. The **15.92 MB** difference at Home is consistent with a cost of rebuilding the playback pipeline. Recreating a room also recreates UI, audio, video, thread and timing resources. The decoder itself has no reliable object counter in this test.

### Timing and reuse controls

Used the same six-visit transfer and append checks on two further fresh guests. The original app path has a new element for each player. In one private variant the Back handler shut down the player while the surface stayed mounted for two seconds. In the other, the diagnostic code parked the closed, empty media element for up to 22 seconds, released it on Home and reused it for visits two through six. The pool still rebuilt the pipeline. Both controls passed 96/96 media samples and 6/6 motion checks with 72 writes, 84 updateend events and six observed transform completions.

| Separate visits on 175 | Back 1 / 6 PSS (MB) | Home +58 s PSS (MB) | Failed sink releases observed |
| --- | ---: | ---: | ---: |
| Ordinary exit | 133.27 / 150.05 | 150.13 | 7 |
| Native shutdown before removing the surface | 131.95 / 142.58 | 142.68 | 0 |
| One reused media element | 134.59 / 148.50 | 148.42 | 10 |

These single runs cannot establish a reliable memory saving. The reuse control still grew by 13.91 MB. Five borrows and the final release on Home were observed. Excluded a final internal PSS reading of 59,485 KiB from allocator comparisons on this guest. It disagreed with 145,048 KiB just before it and with the stable external observations from ten through 58 seconds. The table uses the external measurements throughout. No pooling or fixed exit delay went into the app.

Built **private 176** from `51cd83649c558d3fb4978280a460e1824cd5fa26` with the fixture and shutdown choices. Its first type check caught a nullable surface in the diagnostic code. After a presence check, the same Docker, VPT and content checks passed. SHA-256 `f962a775f658a2f4e87d45942812e40a78c9b47f8a46b2b69d54f21c14fc709f`. Tested ten exits in one guest using the normal HLS player. Each fetched nine complete media fragments and one initialization. All 80 state samples and ten picture pairs passed. The two outer controls recorded two and one failed shared-buffer releases. Detaching the surface before stopping recorded two. No such failure was observed in seven trials that began retiring the player first, including two with immediate Back navigation. Only six transform close messages were captured in this run. Bounded logging can lose events. The mixed sequence still left 165.64 MB in the foreground after the tenth Back.

### Live startup and exit changes

- [`51cd836`](https://github.com/yichuan-huang/bilibili-vega/commit/51cd83649c558d3fb4978280a460e1824cd5fa26) adapts a single call in the pinned HLS parser. On eligible live fMP4 playlists, Shaka can consume its own single-use metadata response for the first media append. The test failed before the helper existed and passed afterwards, including the original reference identity, unavailable and partial entries, initialization changes, discontinuities and the pinned-source rejection. Locally checked a byte-for-byte source round trip around the one replaced call and 13 eligibility cases including recovery, custom start and server control. Compiled the player in Docker. With the same 72 appends over six visits, 171 downloaded 96,110,250 media bytes and 174 downloaded 88,172,790. This eliminated six unused 1,322,910-byte fragments. The two packages differ in diagnostic code, so use this comparison for transfers only.
- [`232a25b`](https://github.com/yichuan-huang/bilibili-vega/commit/232a25b04f496a5d794270d7879bd5625e61a79e) starts the existing live teardown on a final Back before the surface unmounts. It passes navigation through immediately. A menu or seek preview still gets the first Back. The release guard prevents repeated cancellation or deinitialization when the effect also unmounts. Two new tests failed on the previous path and passed after the change, including Home taking over while an adapter is closing. Kept the existing release timeouts, image and allocator policy, buffer goals, stream quality and Home behavior. The trial with explicit removal of the remaining SourceBuffers was discarded.

Used the private six-card fixture on a new `git archive` of `232a25b` for **177**, with the same command and profile as 170. SHA-256 `665a2df064126c533048a4e1f8583d8e68bca05594dd39aaae9b0bdf75ef30fc`. Both 170 and 177 omit the application probes and use an external observer. The following tests compare them on the same simulator using the same command transport. The synthetic URLs in these two packages make them unsuitable for release.

### Twelve live exits with Back

Ran four fresh AArch64 guests in the [reverse-order comparison](simulator.md#isolating-repeated-live-exits) with no Docker work during the measurements. Each visit used four seconds to settle and twelve seconds of samples on the rolling 1080p60 stream. Checked that the same instance returned to the original card. The three Back readings were taken after ten seconds in the foreground. After the last Back, pressed Home and recorded the last two columns of memory at 58 seconds. Units are decimal MB. Columns for sink and transform messages count observed shared-buffer release failures and observed media transform destructor completions.

| Order | Viewer | Back 1 / 6 / 12 PSS | Home PSS | Home USS | Sink / transform | Media downloads | Media bytes |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 170 A | 136.81 / 161.63 / 175.12 | 175.22 | 145.62 | 15 / 12 | 144 | 192,220,500 |
| 2 | 177 A | 135.52 / 153.77 / 164.47 | 159.38 | 130.19 | 0 / 11 | 132 | 176,345,580 |
| 3 | 177 B | 138.02 / 157.13 / 162.40 | 162.52 | 132.73 | 0 / 12 | 131 | 174,997,485 |
| 4 | 170 B | 141.74 / 165.12 / 171.82 | 171.93 | 142.18 | 18 / 11 | 144 | 192,220,500 |

- **Retention.** Mean final Home PSS fell from 173.57 to 160.95 MB, a difference of 12.63 MB using unrounded readings. USS fell by 12.45 MB. The mean increase between Back 1 and Back 12 fell from 34.19 to 26.67 MB. On 177 A alone, PSS fell another 5.20 MB between Home +3.9 and +6 s. The other runs were nearly flat after Home. Both pairs improved, but both updated guests still exceeded 150 MB. Two observations per revision do not establish a bound or isolate the effect of each change.
- **Playback.** Every run passed 144/144 state readings and 12/12 picture pairs. Across all four runs no capture was black and the last exit readings had zero media flags. All playback flags had cleared by the sample at or before 1.982 s on each exit. For visits 2–12 pooled by build, median readiness was 0.774 s on 170 and 0.757 s on 177, with maxima of 2.041 s and 1.134 s respectively. The readiness criterion is the first of two consecutive full state samples. The resolution of polling precludes a claim of faster typical startup. Foreground peak sampled PSS by run was 200.77, 195.39, 191.50 and 205.08 MB.
- **Transfers.** Each run had 12 initialization downloads, no missing or aborted fragment and no repeated media index within a visit. Build 170 always requested fragment 3 before the playable range. Build 177 began with fragment 5 on all 24 visits, avoiding 31,749,840 bytes of unused responses in total. Visit 10 on 177 B ended one fragment earlier at 14. That additional difference is a timing effect and is excluded from the saved probe count. Both builds delivered the same tier.
- **Teardown.** The observer counted 33 failed shared-buffer releases over 24 baseline exits and none over 24 candidate exits. Both revisions yielded 23 observed transform completions out of 24 exits. Logs can omit entries and each exit can produce multiple messages. Neither an absent failure message nor an absent destructor message proves a specific resource lifetime. The residual PSS and the separate descriptor checks rule out treating a zero warning count as evidence that the memory target was met.

### Twelve live exits with Home

In separate fresh guests, pressed Home directly from active playback instead of leaving the room first. Used the same local media, with 11 seconds on Home except for the sixth and twelfth visits. Both of those lasted 60 seconds. The final return after the twelfth Home was followed by one more playback check and Back to the original card. The same app instance survived. The automatic return measurements below include all twelve returns. The media downloads cover the first twelve plays.

| Order | Build | Home PSS after 1 / 6 / 12 (MB) | Home 12 USS (MB) | Resume median / slowest (s) | Media downloads | Failed sink releases observed |
| ---: | --- | ---: | ---: | ---: | ---: | ---: |
| 1 | 177 | 138.63 / 152.19 / 167.52 | 137.79 | 0.625 / 0.886 | 132 | 17 |
| 2 | 170 | 134.18 / 146.68 / 168.57 | 138.85 | 0.477 / 0.641 | 144 | 18 |

Each guest passed 156/156 state samples and 13/13 picture pairs including the last confirmation play. The media flags were clear in the background by 1.983 seconds on the observed checks. The last two columns include different intervals because the native log covers the entire process through the final Back. The 1.05 MB difference at Home 12 is small compared with the variation in the preceding Back test. The newer build was slower to resume in this pair. There is no demonstrated improvement on this path. Both builds run the same synchronous Home shutdown. Only Back starts shutdown from the new navigation handler.

### Home release order

Two more disposable AArch64 viewer builds from `232a25b` used the same Docker commands as 177. They included private local controls and numeric callback timings. Both passed package checks. No setting or diagnostic log was added to the release build.

| Build | Extra control | SHA-256 |
| --- | --- | --- |
| 180 | Change when the live surface is cleared | `176c606eeaf94ab980c060d04e5eb23fac17924676f3f6e2ed4a8a893f6bab27` |
| 181 | Also allow resetting the source without an explicit pause | `beb489fe2e1c675184a2e00e9fc18657c9450790baaa6d53abfd9c928b94b086` |

Each guest played twelve eight-second windows and returned once more for an eight-second confirmation before Back. The first 12 visits downloaded 12 initialization segments and 108 media fragments (144,018,516 media bytes) per guest. In both runs 104/104 playback checks and 13/13 motion checks passed. On each Home the app invalidated the session first, then cleared the surface at one of the points below. All orders kept synchronous native shutdown. Times cover the synchronous release path, including source reset. The callback log is incomplete, especially for the ordinary order. Counted native sink failures within the Home windows only.

| Build | When the app cleared the surface | Background with zero flags by last sample | Failed sink releases observed | Callback times captured (ms) |
| --- | --- | ---: | ---: | --- |
| 180 | Before pause and reset, as on 177 | 4/4 | 7 | 1,139 and 1,128 |
| 180 | After pause, before reset | 1/4 | 6 | 1,159, 1,110 and 1,117 |
| 180 | After pause and reset | 4/4 | 0 | 1,104–1,133 |
| 181 | Before pause and reset | 4/4 | 4 | 1,118–1,147 |
| 181 | After pause and reset | 4/4 | 0 | 1,116–1,147 |
| 181 | After reset without an explicit pause | 4/4 | 0 | 1,125–1,167 |

In visits 2, 9 and 11 of 180, one media flag persisted in the background at ten seconds despite a successful synchronous release result. The observation cannot establish that samples remained audible. All three exits used the order that cleared the surface between pause and reset. Rejected this order. Clearing the surface after reset prevented observed sink errors in these short trials. It also consistently took over one second in the synchronous callback, with or without an explicit pause. Both trials mixed treatments in one process. Their final Home PSS values of 165.70 and 156.78 MB cannot be attributed to any single treatment.

Two fresh guests on 180 then ran [the twelve-Home protocol](#twelve-live-exits-with-home) with one order per process. The post-reset variant ran first. Both passed 156/156 playback samples, 13/13 picture pairs, 12 returns and the final Back. Media downloads count the first twelve plays. The release timings include only recorded successful callbacks. The flag checks were independent of the log.

| Surface clear on 180 | Media downloads | Home 1 / 6 / 12 PSS (MB) | Resume median / max (s) | First clear of all flags (s) | Recorded callback time (ms) | Failed sink releases observed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| After pause and source reset | 132 | 136.46 / 155.68 / 171.74 | 0.687 / 0.882 | 1.949–1.995 | 1,106–1,165 (12/12) | 0 |
| Before pause, current order | 131 | 136.02 / 149.43 / 162.73 | 0.626 / 0.897 | 0.458–1.975 | 127–1,147 (10/12) | 17 |

The order that eliminated observable sink errors still left more background PSS in this pair. It also took over one second in every release callback. The results give no reason to accept this cost for Home. Retained the original Home behavior. The earlier Back change remains independent.

### Locating the first frame without playing

Private **182** used the AArch64 viewer from the same base and test fixture as 175, including the HLS change from `51cd836`. Added track selection, a switch for the first position and counters for the media clock and the SDK's frame statistics. Used the same Docker and package checks. SHA-256 `5d2954fd6bb53d5d8e38641eed80be4f07ad1a3752672b53435fa61072ddd0aa`.

Repeated the paused control twice in separate fresh guests. Each opened six players and sent the same initialization and fragments 3, 5–15 to each player. Only fragment 3 was excluded from appends. Both guests completed 72 appends of 88,181,028 bytes in total, 72 updateend events and six closed sources with empty buffer lists. Neither called play. The only change was whether to set `currentTime` to the first buffered position once, immediately after appending fragment 5. All 12 samples per guest at 3.6 and 10.2 seconds reported paused and a stationary clock.

| Observation | No position change | Set the first position |
| --- | ---: | ---: |
| Clock (ms) / SDK total frame counter in all samples | 0 / 0 | 10,033 / 349 |
| Active media flags at each of 48 checks | 0 | 1 |
| Memory-backed descriptors while attached / after cleanup | 3 / 3 | 67 / 3 |
| Observed transform destructor completions | 0 | 6 |
| First / sixth Back PSS (MB) | 120.19 / 124.68 | 132.07 / 152.41 |
| Change in anonymous memory (MB) | +4.51 | +20.36 |
| Change in allocator bytes in use (MB) | +2.65 | +3.01 |
| Home +58 s PSS (MB) | 124.78 | 152.47 |

The difference in growth between the first and sixth Back was **15.85 MB**. The position change was enough to activate the video pipeline while paused. The counter does not measure pictures presented to the viewer. The observer recorded 24 failed flush operations in each group and 24 additional duration-related warnings in the position group. Neither logged a failed shared-buffer release. The file descriptor counts fell back to the idle value at every cleanup. The controlled input had a gap before its first buffered position. Omitting the position change from real live streams could start at the wrong time or stall playback.

### Comparing individual tracks

First tried a direct progressive MP4 URL in the disposable 175 guest. The native URL source failed to build before a media request reached the loopback server. No stable playback flags appeared within 13 seconds. Excluded the run from comparisons. The HLS app continued to use MSE as recommended in the [Vega playback guide](https://developer.amazon.com/docs/vega/2.0/media-player-select-playback).

Used [stream copy and per-packet validation](simulator.md#separating-audio-and-video-costs) to derive three fMP4 inputs for 182, then repeated the six separate Back visits in a new guest per input. The same 1,320 H.264 packets were present on both video inputs and the same 1,031 AAC packets on both audio inputs. The ordered SHA-256 packet digests were compared independently per track. The input digests below include initialization and all eleven fragments.

| Content | Bytes per visit | SHA-256 |
| --- | ---: | --- |
| AVC and AAC | 14,695,706 | `6019e31865a1c784fba70a3d10108558787b6061ec11171a314184e105def0db` |
| AVC | 14,657,556 | `4a62776d9e34dbd8bc27bc025fbf1f3caaf49d355afcb212fa37392d48fa7c92` |
| AAC | 38,379 | `083e6e313423f03711d07c9625c893d4a352b66dd2d6ff79305d4ae755576508` |

| Content | Back 1 / 6 PSS (MB) | Growth (MB) | Anonymous growth (MB) | In-use growth (MB) | Home +58 s PSS (MB) | Transform closes / sink failures |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| AVC and AAC | 133.48 / 155.63 | 22.15 | 21.75 | 3.04 | 155.73 | 6 / 8 |
| AVC | 127.53 / 149.21 | 21.68 | 21.71 | 2.91 | 149.32 | 6 / 13 |
| AAC | 126.49 / 134.90 | 8.41 | 8.42 | 2.91 | 134.99 | 0 / 0 |

Every run completed 72 transfers, 72 writes and 72 updateend events, with empty buffer lists after each exit. In all 18 visits the media clock advanced 6.597–6.603 s between the two samples. The video groups both had six changing picture pairs, 67 observed memory descriptors while active and three at cleanup. The audio group held three throughout. Shared PSS at cleanup was zero. All 48 checks per input had identical flags within the group. Combined playback had audio, video and media. Video alone had video and media. Audio alone had **only audio**, missing the expected media flag on 48/48 checks. No visual or audibility claim for the audio-only input.

The video-only run reproduced nearly all the growth in the combined run. Audio alone also grew, with a much smaller input. These are separate processes and the deltas cannot be added. This evidence points to video startup, decoding and presentation as the next places to measure. It cannot distinguish decoder-internal allocations from renderer or other worker allocations. The absolute value below 150 MB with audio removed is a diagnostic result only. No user stream lost audio, picture quality or frame rate settings.

### Which live change affects which measurement

Built two private AArch64 viewers using the same Docker, VPT, package and local fixture procedure as 170 and 177. Build 184 used `51cd836`. Build 185 used a fresh archive of `b16372a` with only `Player.tsx` and its regression tests from `232a25b`. Compared all 133 input files across the four variants. Only those two files and the pair `tools/vega-shaka.cjs` and `tools/soak.test.cjs` differed. The SHA-256 digests are `65f3b02706afb14bbe0fd858447291c74cf5750cda4c7ab6d645b6ded088d6b0` for 184 and `f8ef92a2dea3e9d227dbbfba63c8428d2ce47cb5a3e82c2d099746590127253d` for 185.

Repeated the [twelve-Back procedure](#twelve-live-exits-with-back) on fresh guests in order 184, 185, 185, 184. Included the original comparison for reference. All eight runs passed 1,152/1,152 state checks and 96/96 picture pairs in total, without black samples, aborted transfers, missing fragments or a duplicate index within a visit. The observer sums below cover 24 exits per row. Both test pairs used a fresh guest per treatment. The pairs took place at different times.

| Viewer | Change | Two Home PSS readings (MB) | Mean PSS / USS (MB) | Mean Back 1 to 12 growth (MB) | Fragment 3 requests | Failed sink releases / transform closes observed |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| 170 | Neither | 175.22 / 171.93 | 173.57 / 143.90 | 34.19 | 24 | 33 / 23 |
| 184 | Reuse metadata response | 167.37 / 171.60 | 169.48 / 140.40 | 31.01 | 0 | 35 / 21 |
| 185 | Start shutdown before navigation | 165.13 / 173.56 | 169.34 / 139.70 | 31.93 | 24 | 0 / 24 |
| 177 | Both | 159.38 / 162.52 | 160.95 / 131.46 | 26.67 | 0 | 0 / 23 |

The metadata change consistently removed an extra transfer. Starting teardown from Back consistently removed the observed sink errors in these runs. Each individual change had a small mean memory improvement with substantial variation. The combined viewer had the lowest mean and both its readings were below all six other measurements. The differences are descriptive. They do not justify adding two independent savings or treating the memory target as met.

### The first live position

Used two fresh AArch64 viewers from `232a25b` with the same local HLS input as 177. Both passed the same Docker, VPT, package and digest checks. On each of six visits the private player recorded the first positions, media events and elapsed times. Each run passed 48/48 media readings and all six picture pairs. Each received 54 media fragments. See [how to inspect the first position](simulator.md#inspecting-the-first-live-position).

| Private build | Observation | SHA-256 |
| --- | --- | --- |
| 183 | Initial positions and seek events | `967f2056ea23b74a28d46bb0c354cedf7d751a5c1f698b166e7cd804b6009b21` |
| 186 | Also compare the first buffered ranges and try their start for a small gap | `1032769b01313156d28ad45864ea6c3cd1d50d1afd6e7a223dfe576257208f09` |

- On 183 the initial target ranged from 10.005 to 10.021 s. All six starts issued a second position of 10.028 s **1–12 ms** later, while the first seek was in progress. Each start had two assignments, two seeking events and one seeked event. The gap correction in the pinned player can move a position just before the first buffered interval to its start. These observations do not identify the caller or establish two decoder allocations.
- On 186 the media element and first SourceBuffer both reported one range starting at 10.028 s and ending at 12.005 s. No update was in progress at any of the six initial assignments. The pilot allowed a forward adjustment of less than 80 ms. The actual requests were 10.006–10.011 s. Using the observed start gave one assignment, one seeking event and one seeked event on every visit. The final target was unchanged.
- PSS after Back 1 / 6 and Home +58 s was 137.79 / 164.08 / 164.17 MB on 183 and 137.96 / 158.74 / 158.84 MB on 186. A single pair with different measurement code cannot establish savings. The trials show that an extra positioning operation can occur during startup and can be avoided.

### Testing a single initial seek

[`207afb4`](https://github.com/yichuan-huang/bilibili-vega/commit/207afb497db0ffb4c1428ad455b7962ada8aa020) narrows the experiment to the first position assignment for live fMP4 without a recovery or explicit positive start. It requires metadata-only readiness, zero current position, no seek in flight and exactly one range with at least 100 ms available. The range must begin at most 50 ms ahead. The hint expires on use or on playback. If a range read fails the SDK receives the original time. The Shaka timeline and all later seeks remain under player control.

The first two cases expecting alignment failed before the fix. Ran the four focused cases after the fix, including the actual registration path, a retry, transport streams, a late seek, missing, detached and invalid ranges, moving media and already valid positions. All passed. The host passed strict application types, formatting, 19 unit, 130 client, 39 soak and 4 viewer checks. The type check retained 44 known vendor diagnostics.

Built private **187** from the commit above in a clean archive with only the room fixture. Used the same Docker and package checks as 177. SHA-256 `ec16add355756434259eef9f0e4eb150b2a14d57da124fa0ff2fd411fc53b2b3`. Repeated the [twelve-Back procedure](#twelve-live-exits-with-back) in order 187, 177, 177, 187, with a new empty guest each time. No position counters in these packages.

| Run | PSS at Back 1 / 6 / 12 (MB) | PSS / USS at Home +58 s (MB) | Readiness median / max after first entry (s) | Sampled peak PSS (MB) |
| --- | ---: | ---: | ---: | ---: |
| 187 first | 138.62 / 160.91 / 164.35 | 164.47 / 135.04 | 0.709 / 0.925 | 199.30 |
| 177 second | 137.93 / 160.01 / 170.94 | 171.00 / 141.73 | 0.721 / 0.963 | 203.32 |
| 177 first | 135.14 / 152.43 / 166.43 | 166.55 / 140.16 | 0.720 / 0.993 | 187.80 |
| 187 second | 138.42 / 172.84 / 168.88 | 168.99 / 139.78 | 0.710 / 0.947 | 204.29 |

All four runs received 12 initialization segments and 132 media fragments (176,345,580 media bytes each). None had a duplicate, an aborted transfer or a missing fragment. All 576 state readings and 48 picture pairs passed. No black capture or failed shared-buffer release was observed. All exits cleared the flags within 1.978 s at the available sampling resolution. Observed transform completions numbered 22 on 177 and 24 on 187 across 24 exits each.

Mean Home PSS / USS was 168.78 / 140.94 MB on 177 and 166.73 / 137.41 MB on 187. The PSS difference reversed from −6.53 MB in the first pair to +2.44 MB in the second. The second 187 guest reached 180.32 MB after the eighth Back, then fell to 168.32 MB after the ninth. The original pair of 177 runs had a lower mean of 160.95 MB. Across all four 177 runs it was 164.86 MB. No repeatable memory benefit or speedup can be assigned to the single positioning change.

On a separate 187 guest, direct Home from the live player gave **137.08 / 149.76 / 166.29 MB** PSS at the end of visits 1, 6 and 12. The first six ten-second samples were below 150 MB. The last six were above. The twelve automatic returns had median 0.425 s and maximum 0.645 s. All 156 state checks and 13 picture pairs passed, including the confirmation play and final Back. All Home visits cleared the media flags by 1.975 s. There were 132 media downloads across the first twelve visits. Observed 17 failed shared-buffer releases over the process lifetime. Direct Home still uses the synchronous release order. See the [initial Home pair](#twelve-live-exits-with-home) for context. Each Home result uses just one process per build.

For remote input in another fresh guest, repeated the seven short Back sequences twice. The first four seconds of playback included a pair of moving images. Confirmed the three playback flags before Back, zero afterwards and the expected final card in **14/14** trials. With no following key, focus returned to the original card. Right at 0, 30, 80, 120, 200 or 350 ms after Back command completion moved focus to the adjacent card. Elapsed time from issuing Back to first observing the expected card was 0.549 s at the median and 0.783 s at maximum, including polling and command latency. On eight trials the separate check at two seconds produced no matching card in the automation tree. A repeat confirmed the expected card in all eight by 2.311 s without another key. This test covers routing and focus. It cannot measure frame pacing on a physical TV.

### Is a visible video surface required for the growth?

Used the [paused first-position control](#locating-the-first-frame-without-playing) on 182 with two additional guests omitting the SDK surface binding and a second ordinary guest. The fixture still mounted the same React view. In the unbound guests the app read the experiment choice before initializing the player and intercepted every call to its surface setter before forwarding a handle. The observer recorded seven binding attempts in each unbound run. This changes only the application handoff. The SDK remains free to set up internal output resources.

Every guest had 72 appends totaling 88,181,028 bytes, 72 update completions, six closed sources and six empty buffer lists. Each of 48 readings per guest had one active flag. All 12 clock and SDK samples per guest reported a paused clock at 10,033 ms and a total frame count of 349. The count describes SDK activity. We did not expect moving pictures or assess visual output in these controls.

| Surface binding on 182 | PSS at Back 1 / 6 (MB) | Growth (MB) | Anonymous / in-use growth (MB) | Home +58 s (MB) |
| --- | ---: | ---: | ---: | ---: |
| Enabled, previous guest | 132.07 / 152.41 | 20.34 | 20.36 / 3.01 | 152.47 |
| Skipped | 132.14 / 155.82 | 23.69 | 23.28 / 3.06 | 155.94 |
| Enabled, repeat | 133.75 / 153.51 | 19.76 | 19.30 / 3.01 | 153.40 |
| Skipped, repeat | 131.61 / 151.32 | 19.70 | 19.29 / 3.03 | 151.41 |

All 24 visits showed 67 memory-backed descriptors while attached and three after cleanup, zero final shared PSS and one observed media transform close per visit in aggregate. There were no captured sink release failures. The unbound guests reproduced the increased anonymous footprint without an application-provided display handle. This narrows the investigation to work the stack can do while preparing the first frame. It leaves the decoder, native output allocation and allocator reuse as possible contributors.

### Skipping a seek when playback can start near zero

On 182, used the [remuxed two-track input](#comparing-individual-tracks) to play six times in each of four guests, with or without an explicit assignment of the initial buffered position. Reversed the order in the second pair. Each guest received and appended exactly 88,174,236 bytes. All 192 flag checks, 24 picture pairs and 24 clock pairs passed. The clocks advanced 6.596–6.604 s per pair. The output has real audio and video tracks. The check does not measure audibility or synchronization.

| Position on the remuxed input | Initial idle PSS (MB) | Back 1 to 6 growth (MB) | Home PSS / USS (MB) | File PSS at trim 6 (MB) |
| --- | ---: | ---: | ---: | ---: |
| Set, first pair | 89.31 | 22.15 | 155.73 / 126.48 | 78.49 |
| Omit, first pair | 83.59 | 13.87 | 138.58 / 113.45 | 69.25 |
| Omit, second pair | 85.99 | 15.36 | 143.20 / 117.24 | 72.99 |
| Set, second pair | 89.28 | 17.65 | 151.70 / 122.43 | 78.09 |

Mean growth across exits fell from 19.90 to 14.62 MB. Both runs without an explicit position started with lower idle PSS and had lower file PSS at the sixth trim. The full difference between the two Home means of 153.71 and 140.89 MB cannot be assigned to seeking.

**Rejected for ordinary live streams.** Repeated a single start with the original fMP4 initialization and fragments 5–15, omitting the position change. This input has a gap until about 10 s. All twelve responses arrived. The end of the buffered range reached 32.021 s, but the clock and frame counter were still zero at both 3.6 and 10.2 s, with a metadata-only ready state. No stable playback appeared in 20 s. Excluded this failure from memory comparisons and kept the initial live seek. Neither the remuxed data nor the no-seek option is in the app.

### Tracking the same objects across 36 alternating entries

Built **private 188** in a fresh archive of `207afb4` with the local fixture and numeric instrumentation, using the same Docker, VPT and archive checks as 187. AArch64 viewer SHA-256 `d06251907a35b1ad911aa4f51e84b8e2ca7104fcd0f0db496d61101d298c999a`. Alternated two local room IDs on the same 1080p60 stream in [one fresh guest](simulator.md#alternating-live-rooms). Used weak references for the four JavaScript wrappers and read-only C++ observations of this app's own memory and descriptor counts. PSS below is in decimal MB.

- Every active observation at about 6.4 s had exactly one reachable video element, one MediaSource, one SourceBuffer and one Shaka player among all visits so far. Every observation 250 ms after the ordinary library cleanup had **zero reachable targets** in each category. The counters covered all 144 wrappers. Each visit reached playing with one position assignment before the first playing event.
- All 36 active readings had 67 memory-backed descriptors and 16 KiB shared PSS. All 36 cleanup readings had three such descriptors and zero shared PSS. No descriptor read failed. The native observations after cleanup agreed with external PSS at ten seconds within 0.026 MB.
- All 432 scheduled playback readings and 36 picture pairs passed. No black capture. The player received 36 initialization segments and 395 complete media fragments (527,688,645 bytes). Visit 32 ended one fragment earlier. No aborted or missing fragment or duplicate index within a visit. Observed 34 transform closes and one failed shared-buffer release. Readiness for visits 2–36 had median 0.717 s and maximum 1.633 s. The latest observed flag clearance was 1.987 s.

| Back | External PSS | Anonymous PSS | File PSS | Allocator in use | Allocator free | Direct mappings | Threads |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 141.01 | 62.57 | 78.46 | 28.59 | 28.91 | 2.23 | 43 |
| 6 | 164.13 | 85.70 | 78.45 | 31.73 | 71.07 | 2.23 | 42 |
| 12 | 178.37 | 99.95 | 78.45 | 32.39 | 106.46 | 2.23 | 42 |
| 24 | 174.76 | 96.33 | 78.45 | 33.59 | 144.55 | 2.23 | 42 |
| 36 | 179.37 | 100.97 | 78.41 | 34.75 | 149.43 | 2.23 | 42 |

The first twelve exits accounted for a 37.36 MB increase over the first Back. The following twelve lost 3.62 MB and the last twelve gained 4.62 MB. From exit 12 onward PSS ranged from 174.76 to 190.48 MB. Home +58 s ended at 179.49 MB PSS and 150.29 MB USS. The initial rise slowed substantially over these visits. This sample cannot establish a permanent ceiling.

The increase from the first to last Back was almost entirely anonymous. Allocator bytes in use rose by 6.16 MB, including a smaller rise between exits 12 and 36. Free capacity includes pages the allocator may already have returned to the OS. These overlapping columns cannot be summed. Together with the [page observations](#page-residency-after-updateend) the results support native heap retention as one contributor. They show no accumulation of reachable wrappers or open memory descriptors. They cannot account for every allocation inside the native player.

### Comparing 36 live switches without probes

From 2026-12-31 through 2027-01-01 UTC ran the [extended switching procedure](simulator.md#alternating-live-rooms) in fresh AArch64 guests. The private copies have the same local cards and stream. No in-app diagnostic counters. The first comparison was 187, 170, 170, 187. Then ran 177 twice, followed by 184, 185, 185, 184. The latter group followed an incomplete 184 run. Each table row contains two complete runs. Builds 170 and 177 were measured in separate blocks, with unpaired guest variation.

| Viewer | Two Home readings (MB) | Mean Home PSS / USS (MB) | Mean growth Back 1 to 36 (MB) | Starts over 1 s after first / 70 | Max after first (s) | Failed sink releases / transform closes observed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 170, before these changes | 159.42 / 173.15 | 166.29 / 138.26 | 28.40 | 8 | 1.878 | 100 / 71 |
| 184, reuse metadata response | 193.81 / 176.12 | 184.96 / 155.49 | 46.64 | 0 | 0.971 | 89 / 65 |
| 185, start shutdown on Back | 178.76 / 172.47 | 175.61 / 146.05 | 37.62 | 8 | 1.854 | 1 / 71 |
| 177, both changes | 176.10 / 163.19 | 169.64 / 140.20 | 33.39 | 1 | 1.113 | 1 / 70 |
| 187, also combine initial seeks | 175.78 / 175.82 | 175.80 / 146.31 | 36.13 | 0 | 0.882 | 0 / 72 |

- **Playback.** The ten complete runs passed all 4,320 foreground checks, 360 picture pairs and 360 focus returns with zero black captures and no playback flags at the final exit observations. The maximum observed time to clear the flags was 2.003 s. Pooled median readiness after the first entry was 0.681 s on 170 and 0.683 s on 177. Long waits were less frequent on 177. This does not establish a lower typical start time.
- **Transfers.** The 72 visits on 170 received 864 media fragments. The 72 visits on 177 received 792. Both had 72 initialization requests. The difference was exactly one unused 1,322,910-byte response per visit, or 95,249,520 bytes total. Neither group had missing, aborted or duplicate fragments. The first 187 run ended one visit a fragment earlier.
- **Incomplete control.** The first 184 guest passed all 336 checks and 28 picture pairs on the first 28 visits. On entry 29 the media clock advanced through 15 and 20 s. All 11 media responses and initialization arrived without request failures. The guest failed the two-consecutive-full-state test within 20 s and had only one flag at the last observation. The original counter did not identify which flag remained. No claim about audio or visible motion on that visit. Excluded it from the table. Updated the local observer to retain the individual flag states on timeout. Both fresh repeats completed.
- **Decision.** The two 187 results were higher than both reference 170 readings. [`3167ffa`](https://github.com/yichuan-huang/bilibili-vega/commit/3167ffa1dd3863ee0e8e28404b5851c398aece3f) removed the experimental position adjustment. Its Git tree is identical to `232a25b`, the code used for 177. Combining position assignments reduced the number of native calls, but the results do not isolate a reliable memory advantage or prove a regression caused solely by this change. Keep the two reproducible effects from 177, fewer downloads and fewer observed sink errors. Mean PSS at Home on 177 was **3.36 MB higher** than 170 after 36 alternating entries. The [first twelve-entry comparison](#twelve-live-exits-with-back) had favored 177. Neither result establishes a steady-state saving or compliance with 150 MB.

### Rapid switching with a short stop in the library

Used the [short switching protocol](simulator.md#switching-before-the-library-has-been-idle-for-five-seconds) on 2027-01-01 UTC. The previous cleanup timer needed five seconds of idle time after Back. Moving to the other room within that period cancels cleanup. This test measures the memory left while choosing another card, the peak during playback and the eventual reading after Home separately.

In a disposable copy, changed the quiet period to two seconds for live room exits. The same release barrier, input cancellation, hidden-app handling and single collection still apply. VOD and casting keep five seconds. Two new regression cases failed on the previous code. They check input rescheduling, a later VOD exit and an old release finishing in the next room. The first local type check found that a nullable ref read inside a callback had lost its narrowing. Capturing the checked delay before scheduling fixed it. The five focused cases, the application type check and formatting then passed.

Three private AArch64 viewer builds used the same fixture, Docker procedure, VPT validation, unpacked bundle checks and external observer as 177, with no measurement code in the app. Compared the copies of the playback sources and fixture endpoints before using the results.

| Build | Playback code with a two-second quiet period | SHA-256 |
| --- | --- | --- |
| 189 | As 177, both changes on `3167ffa` | `5a39947173093c4dce12379b14465ba71074a3a84a5b403bdf9768ce2fb5ba93` |
| 190 | As 170, neither change on `b16372a` | `4e3423753405d44b563da75967af67427483e1e59f4dce7437efc52ce595993d` |
| 191 | As 185, only the live Back handler from `232a25b` on `b16372a` | `149cfb625bb7e34e27e1bce8aeccf6ac8b38a28dda1583230161e894ed1e1fe0` |

Ran fresh guests in three blocks, first 177, 170, 189, 189, 170, 177, then 185, 184, 184, 185, and finally 190, 191, 191, 190. Each guest alternated between two local rooms twelve times. From Back to the next OK or Home took 3.000–3.716 s. The library column averages each run's maximum reading taken about 2.6 s after Back (2.591–2.660 s). The playback column averages each run's peak among the 96 active readings. The last background reading was 58 s after Home. Memory in decimal MB.

| Build and quiet period | Peak in library | Peak while playing | Home PSS, both runs | Mean Home PSS / USS | Failed sink releases / transform closes observed |
| --- | ---: | ---: | ---: | ---: | ---: |
| 170 baseline, 5 s | 192.73 | 194.54 | 165.70 / 159.03 | 162.36 / 134.14 | 34 / 24 |
| 190 baseline, 2 s | 176.94 | 199.71 | 178.23 / 175.81 | 177.02 / 149.10 | 36 / 24 |
| 184 first fragment reuse, 5 s | 211.62 | 211.69 | 182.26 / 183.44 | 182.85 / 153.47 | 37 / 24 |
| 185 earlier shutdown, 5 s | 200.22 | 203.14 | 171.58 / 171.49 | 171.53 / 142.70 | 0 / 24 |
| 191 earlier shutdown, 2 s | 174.41 | 197.09 | 180.58 / 168.15 | 174.36 / 144.66 | 0 / 24 |
| 177 both changes, 5 s | 202.90 | 202.71 | 180.75 / 176.73 | 178.74 / 150.83 | 0 / 24 |
| 189 both changes, 2 s | 175.65 | 207.09 | 168.19 / 174.79 | 171.49 / 141.83 | 0 / 24 |

All 1,344 playback samples, 168 picture pairs and 168 returns to the expected card passed. No black captures, missing fragments, duplicate indices within a visit or aborted requests. All exits showed zero media flags within 2.008 s. Build 177 used 192 media responses over 24 visits, as did 184 and 189. The other builds used 216 or 217. A longer first start on the second 185 guest and one extra playable fragment on each of the second 185 and 190 guests are included.

Compared with 177, the two-second timer on 189 reduced the mean library peak by 27.25 MB. The sampled playback peak increased by 4.38 MB. Mean Home PSS fell by 7.25 MB, but was **9.13 MB above 170** in this block. In all three comparisons with and without the shorter timer, the library peak was lower with the shorter timer. Background results varied in both directions. The timing of a quiet interval affects which work completes before the next player starts.

### Direction keys during cleanup

Checked the [timed Right sequence](simulator.md#switching-before-the-library-has-been-idle-for-five-seconds) on 177 and 189 in separate fresh guests. Both passed 16/16 trials including the reverse order. Every trial showed motion first, then both requested focus positions, cleared media flags and ended on the second card. Commands were issued 1.842–2.455 s after Back, rounded to the nearest ms. Median time to observe the first card was 0.549 s on 177 and 0.552 s on 189. Median / maximum from Right to observing the second card was 0.085 / 0.126 s and 0.085 / 0.141 s respectively. At the additional 3.55 s check, three empty UI results on 177 and eight on 189 needed rechecking. Every recheck found the expected card by 3.79 s. These measurements include the command and tree polling overhead.

The [immediate Right test](#live-buffer-cleanup-controls) also passed 14/14 trials on 177. Median time from Back to observing the requested card was 0.549 s and the maximum was 0.769 s. Seven empty results at two seconds needed a recheck. All had settled by 2.313 s.

### Separate native trim and JavaScript collection

In **private 192**, moved just the first native trim to two quiet seconds. Kept collection and any final trim three seconds later, subject to the existing release, navigation and input guards. Used the same private inputs as 189. Docker, AArch64 viewer package checks, VPT and unpack checks passed. SHA-256 `e8a0adc909473fd2dbb084be6eac50fa6e3867567012d81e8b03415898a04a9a`.

- On the first 192 guest the last two starts took 3.613 and 5.127 s. Their final library observations still showed one and two media flags. The filtered observer recorded two fatal media events with audio errors and an incomplete cleanup. At Home the app entry was missing from one state query. The test stopped without a second query. A missing reading cannot distinguish an exit from an incomplete state dump. The 96 full playback checks and 12 changing picture pairs did not catch this problem. No background value from that guest. Kept the incomplete series separately and added individual flag states on exit and repeated process checks on any missing entry in subsequent tests. The simulator has shown [audio errors in other builds](#audio-failure-after-switching-episodes). There is insufficient evidence to attribute this one to cleanup timing.
- Ran 192, 189, 170, 170, 189, 192 in new guests. On one additional 192 launch, the initial focus check timed out before the first visit. Stopped and repeated from a clean guest. All six complete runs passed 576/576 playback samples, 72 picture pairs and 72 focus returns. No missing or aborted fragments and no black frames.
- On these six runs alone the mean library peak / playing peak / Home PSS in decimal MB was 197.88 / 198.54 / 166.47 on 170, 168.45 / 196.70 / 168.39 on 189 and 186.59 / 204.18 / 169.31 on 192. Splitting the work yielded no convincing improvement. Kept a single cleanup and excluded 192.

**All rapid comparisons of 170 and 189.** Four complete runs per build, 48 visits each. Peak readings are means of per-guest maxima. Home is 58 s after leaving the library. Warm starts exclude the first visit on each guest.

| Build | Mean library peak | Mean playing peak | Mean Home PSS / USS | Warm median / max (s) | Media downloads | Failed sink releases / transform closes observed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 170 | 195.31 | 196.54 | 164.41 / 135.78 | 0.680 / 1.870 | 434 | 71 / 47 |
| 189 | 172.05 | 201.89 | 169.94 / 140.93 | 0.693 / 0.942 | 384 | 1 / 48 |

The two-second cleanup reduced the sampled library peak across both blocks of runs. Compared with 170, 189 left **23.26 MB less at that peak**, 5.35 MB more at the sampled playback peak and **5.53 MB more at Home**. The benefit is confined to the gap between players in this test. It does not meet the 150 MB background target. Of the 50 fewer downloads, 48 represent the unused metadata request and two reflect different end points.

### Ordinary exits with the shorter live delay

Ran 189 twice in fresh simulators with the [twelve-Back protocol](#twelve-live-exits-with-back). The 170 measurements in the initial comparison were collected earlier, so this comparison does not control for order. All 288 media readings, 24 picture pairs and 24 focus returns passed. Each guest received 132 complete media responses (176,345,580 bytes) and 12 initialization responses. No missing or duplicate fragments, aborted requests or black captures. No observed sink release failures, with 22 transform closes recorded across 24 visits. The latest observation needed to confirm clearance was 1.975 s.

| 189 guest | Back 1 / 6 / 12 PSS (MB) | Peak active PSS (MB) | Home PSS / USS (MB) | Readiness median / max after first (s) |
| --- | ---: | ---: | ---: | ---: |
| A | 140.30 / 165.01 / 172.47 | 197.75 | 172.56 / 142.93 | 0.765 / 1.051 |
| B | 135.68 / 151.06 / 158.62 | 189.88 | 158.72 / 129.44 | 0.772 / 1.014 |

Mean Home PSS was 165.64 MB, 7.94 MB below 170 and above both the initial 177 mean and the target. Mean growth between the first and twelfth Back was 27.55 MB versus 34.19 MB on 170. The spread between the two new guests exceeded the difference of means. This result alone does not establish a background improvement.

The [immediate Right check](#direction-keys-during-cleanup) on a separate 189 guest passed all 14 trials, including moving pictures, focus and zero flags on exit. Median and maximum time from Back to the target were 0.567 and 0.763 s. Seven empty UI reads at two seconds resolved by 2.249 s.

### Extended switching with the shorter live delay

Repeated the [36-visit comparison](#comparing-36-live-switches-without-probes) twice on 189 with an empty simulator for each run. The earlier comparisons used the five-second quiet period. The first four PSS readings are from the library ten seconds after Back. All memory measurements below are in decimal MB.

| 189 guest | Back 1 / 12 / 24 / 36 | Home PSS / USS | Peak active PSS | Readiness median / max after first (s) | Media responses | Failed sink releases / transform closes observed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| A | 139.60 / 163.05 / 175.86 / 175.73 | 175.85 / 146.62 | 213.67 | 0.686 / 1.091 | 396 | 1 / 36 |
| B | 140.78 / 165.99 / 180.76 / 178.92 | 179.04 / 149.39 | 214.48 | 0.715 / 1.129 | 395 | 0 / 36 |

All 864 state samples, 72 picture pairs and 72 returns to the expected card passed. Flags cleared by 1.983 s. No black frames, missing or aborted fragments or duplicate media index within a visit. The last twelve visits in each run showed little net growth. The mean Home reading was **177.44 MB**. That was 11.16 MB above 170 and 7.80 MB above 177 using the unrounded readings. A higher reading with the shorter timer in this small sample cannot isolate the timer as the cause. The gain during brief stops in the library did not extend to sustained switching. **Rejected the two-second timer** and kept the original five-second quiet period in both editions. No delayed second stage, repeated collector or runtime tuning was added.

### Changing live buffer duration

Tested actual media retention separately from cleanup timing. Used the previous five-second quiet period and the HLS and Back changes on `3167ffa`. Built two more AArch64 viewer packages from clean archives with the same local fixture, no instrumentation, and one change each to the configuration for live fMP4. Used the same Docker, VPT, package and digest checks as 177. The selected tier, stream content, rebuffering goal, one-fragment lookahead on Original and recovery behavior stayed fixed.

| Private build | Experiment | SHA-256 |
| --- | --- | --- |
| 193 | Reduce the target for already played media from 4 to 2 s | `eecbdbb6ba3b11d579788101f125e9d1ca3742f84a2e3145af6fdf7d24971eb8` |
| 194 | Reduce the forward buffering goal from 8 to 4 s | `cc410c3fcdebeac79ed363f3581a77e3bedd11b255ef3a66cb555883634eceaa` |

Ran the [twelve-visit Back test](#twelve-live-exits-with-back) in order 193, 194, 177, 177, 194, 193. Each app ran in a new guest without Docker work. All 864 playback samples, 72 picture pairs and 72 expected focus returns passed. No black captures, missing responses, aborted transfers, duplicate fragment index within a visit or observed sink release failure. All exits showed zero media flags within 1.995 s. Memory is main-process PSS or USS in decimal MB. Each row gives two measurements at Home +58 s, then the means across those two runs.

| Build | Home PSS | Mean Home PSS / USS | Mean Back 1 to 12 growth | Mean active peak | Media downloads in 24 visits | Median start after first (s) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 177 unchanged | 160.72 / 171.94 | 166.33 / 136.79 | 22.76 | 198.27 | 264 | 0.720 |
| 193 less behind | 168.18 / 168.99 | 168.58 / 138.79 | 28.90 | 194.21 | 264 | 0.733 |
| 194 less ahead | 178.11 / 169.74 | 173.93 / 144.61 | 33.82 | 199.05 | 258 | 0.735 |

The configured times are goals. The pinned player also considers segment length and the eviction interval, and a live playlist may have little data ahead. The smaller forward goal reduced complete responses by just six, all at the ends of visits. Neither change lowered mean PSS after Home. The slightly smaller active peak on 193 was within the variation of the two control runs. **Keep both existing buffer goals.** Across the initial pair, the [position controls](#testing-a-single-initial-seek) and this control, all six 177 runs of the same protocol gave 159.38–171.94 MB after Home, mean 165.35 MB. The original 170 pair averaged 173.57 MB. The groups had different sizes and timings.

Reviewed the installed W3C media definitions and the [Vega media lifecycle](https://developer.amazon.com/docs/vega/latest/media-player-requirements). The supported release path remains player deinitialization. The [manifest process settings](https://developer.amazon.com/docs/vega/2.0/manifest-processes) describe component grouping. We found no supported way there to set allocator limits before the React Native process starts. The [earlier thread-safety issue](#process-wide-allocation-policy) still applies. Keep allocator settings unchanged.

### Five minutes at Home after twenty switches

The [twenty-visit test](simulator.md#five-minutes-idle-after-twenty-room-visits) used 170, 177, 177, 170 in fresh guests. Build 177 uses the same application code as `3167ffa`. Used the same local 1080p60 stream and normal release configuration. The library stayed open for five minutes after visit 20. Each guest then spent five minutes on Home. Each started with seven library samples over 30 s. The library and Home columns give the median of the last twelve readings from 245 to 300 s. Active PSS gives median / nearest-rank P95 / sampled maximum over 240 observations. All memory values are decimal MB.

| Guest | Initial PSS | Active PSS | Back 1 / 10 / 20 PSS | Idle library PSS | Home PSS / USS | Home PSS above initial |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 170 A | 89.95 | 186.31 / 197.66 / 206.10 | 136.02 / 158.58 / 176.56 | 176.68 | 176.53 / 147.03 | 86.58 |
| 177 A | 89.24 | 190.39 / 196.81 / 198.86 | 137.59 / 162.77 / 171.59 | 171.70 | 171.55 / 142.46 | 82.30 |
| 177 B | 89.59 | 187.90 / 200.17 / 201.59 | 139.24 / 159.69 / 169.56 | 169.70 | 169.58 / 140.08 | 79.98 |
| 170 B | 89.74 | 201.99 / 210.23 / 211.90 | 137.92 / 181.62 / 177.40 | 177.54 | 177.40 / 147.62 | 87.66 |

- **Persistence.** Mean Home PSS fell from 176.96 to 170.56 MB, a 6.40 MB difference. The mean increase over each guest's own pre-playback library fell from 87.12 to 81.14 MB. The 150 MB target remained out of reach. From 58 through 300 s on Home, PSS varied by at most 3 KiB per guest. No additional media flags or continuing background increase appeared. Swap PSS and DRM read zero. No reliable RSS reading. The five-minute wait gives little reason to expect another idle timer to solve the problem.
- **Playback.** All 960 scheduled samples, 80 picture pairs and 80 focus returns passed, with no black captures, missing or aborted requests or duplicate fragment indices. All flags cleared by 1.987 s. The old build received 480 media fragments and the new one 439. The latter skipped 40 redundant metadata requests and stopped one visit a fragment earlier. Median / maximum readiness after the first visit in run order was 0.670 / 1.663, 0.673 / 0.920, 0.695 / 1.890 and 0.669 / 1.685 s.
- **Return.** All four instances survived the idle periods. The expected second card was visible in 0.371–0.384 s after reopening the app. The additional play took 0.690 s on both older guests and 0.924 and 0.910 s on the newer guests. All 48 follow-up samples, four picture pairs and four final Back actions passed. The filtered log across the twenty visits and confirmation play recorded 65 failed sink releases and 39 transform closes on 170, zero failed releases and 41 closes on 177. These counts do not measure audible output or decoder allocations.

### Rechecking rapid entry on the selected live code

Repeated the [short switching test](#rapid-switching-with-a-short-stop-in-the-library) in order 177, 170, 170, 177. No timer changes in these builds. All 384 media samples, 48 picture pairs and 48 focus returns passed. No transfer errors, duplicate media indices or black images. The two Home PSS readings were 168.79 and 159.89 MB on 170, 171.08 and 179.39 MB on 177. These newer guests reproduced the higher rapid-switching result.

Through this block, mean PSS at Home +58 s was **164.39 MB on 170** (six runs, range 159.03–169.77) and **176.99 MB on 177** (four runs, range 171.08–180.75). Mean library peaks were 195.42 and 200.96 MB. Mean sampled playback peaks were 196.72 and 200.96 MB. Limiting the comparison to the four runs per build in blocks that included both 170 and 177 gives 163.35 and 176.99 MB at Home. Those 48 visits per build used 432 and 384 media fragments and logged 70 and zero failed sink releases. **The fast case regressed on this fixture.** Improved teardown messages and fewer requests cannot be used as substitutes for measured memory.

### Cleanup on the next live selection

Built three private AArch64 viewers from `3167ffa` with the same synthetic rooms and no in-app measurement code. The release barrier could mark a retired live visit ready for cleanup. If another room was selected from the library before five quiet seconds elapsed, the experiment requested the operation below just before opening the next player. It never waited for a still-busy adapter. Normal idle, Home and VOD retained their existing paths. Used the same Docker, VPT, package and digest checks as 177. No direct call counts are available in these builds.

| Build | Operation | SHA-256 |
| --- | --- | --- |
| 195 | Trim, optional collection, trim on success | `ece855a8033f588d384876e1af445ce6308de79f0691ad34f17a2ec402e20e9b` |
| 196 | Trim only | `27422297b83cd082070ccef9bd8dad7848fbf9b907dd6511a001063da3db50b4` |
| 197 | Optional collection only | `784fea3fcc8fe2704afc96219cd938c0866f8311d947acd4dfab2b447e51234f` |

Tested in order 195, 196, 197, 197, 196, 195. Fresh guest per run. All 576 playback samples, 72 motion pairs and 72 returns passed. No black frames or incomplete transfers. Build 196 received one extra fragment in its second run. All the others received 96 each. All memory in decimal MB.

| Build | Home PSS | Mean Home PSS / USS | Mean active peak | Repeat readiness median / max (s) |
| --- | ---: | ---: | ---: | ---: |
| 195 | 176.68 / 169.53 | 173.11 / 143.39 | 197.75 | 0.692 / 0.972 |
| 196 | 187.09 / 182.31 | 184.70 / 155.02 | 209.11 | 0.683 / 1.170 |
| 197 | 171.81 / 182.19 | 177.00 / 150.10 | 200.36 | 0.689 / 0.906 |

None improved on the earlier 170 mean. Even the lowest pair mean remained within the range of the 177 observations. Keep synchronous collection out of navigation.

### When to start live prefetch

Retained the normal five-second cleanup and eight-second forward goal. Built two private AArch64 viewer packages from `3167ffa` with the same synthetic cards and streams. Passed the same Docker, VPT, archive and digest checks as 177. On Original fMP4 the pinned player normally permits one request ahead of the current fragment. All other sources already use zero. There is no app instrumentation in these builds.

| Build | Original fMP4 behavior | SHA-256 |
| --- | --- | --- |
| 198 | Start without prefetch and set the limit to two on the first playing event | `6019b2178c66720aeb961d2843c9653d3ba09ac76bf9e2286ddd42993519bef4` |
| 199 | Disable lookahead throughout playback | `6cd00e4650d864b6cfadecd7778e622115d42c99bc226df7d26c9281653f1c3e` |

First ran 198, 199, 199, 198. Followed with 177, 198, 198, 177 using the same [rapid protocol](#rapid-switching-with-a-short-stop-in-the-library). All eight guests passed 96 state samples and twelve picture pairs each. All 96 visits restored focus and cleared flags, with no skipped or duplicate fragment, aborted transfer or black capture. Each guest received the same 96 media fragments (127,578,048 bytes). For successfully completed transfers, the median gap between the recorded arrivals of the second and third media requests in each visit was 0 ms on 177, 20.5 ms on 198 and 14 ms on 199 across the available runs. The server records arrival times to the nearest millisecond when a transfer succeeds. This comparison excludes the initialization request.

| Group | Mean initial PSS | Both Home PSS readings | Mean Home PSS / USS |
| --- | ---: | ---: | ---: |
| First 198 pair | 84.24 | 156.78 / 162.57 | 159.68 / 134.73 |
| 199 pair | 86.14 | 174.68 / 169.22 | 171.95 / 145.55 |
| Additional 177 pair | 89.54 | 170.11 / 171.49 | 170.80 / 141.15 |
| Second 198 pair | 89.72 | 184.32 / 165.36 | 174.84 / 145.31 |

The lower first pair did not repeat under similar initial PSS. The four 198 runs ranged from 156.78 to 184.32 MB and averaged 167.26 MB after Home. With the additional 177 pair, mean Home PSS over six runs each was **164.39 MB on 170 and 174.92 MB on 177**, an increase of 10.53 MB when cycling quickly. The 177 mean library peak was 200.20 MB and the mean sampled playback peak was 200.13 MB. The 72 visits to 177 skipped 72 redundant responses and showed no sink release failures. The corresponding 72 visits to 170 logged 107 observed failures. All retained the same source quality.

### Delayed media requests and the prefetch decision

Ran the [delayed fragment procedure](simulator.md#delayed-live-fragments) on fresh AArch64 guests in order 177, 198 and 170. Two visits at each delay, on one rolling 1080p60 input. The server delayed each media request independently. It kept the playlist and initialization responses unchanged. A single run per build gives a timing check under controlled delays. It cannot establish a memory improvement. Readiness is the first of two consecutive complete playback states measured from OK, including command and polling overhead.

| Viewer | Median readiness at 700 / 1,450 / 2,180 ms delay (s) | Complete states | Changed pairs | Completed fragments / unfinished requests | Home +58 s PSS / USS (MB) |
| --- | ---: | ---: | ---: | ---: | ---: |
| 170 earlier | 2.266 / 3.649 / 5.735 | 144/144 | 66/66 | 98 / 6 | 154.69 / 126.35 |
| 177 selected | 1.651 / 2.406 / 3.160 | 144/144 | 66/66 | 88 / 4 | 157.04 / 128.80 |
| 198 defer until playing | 1.782 / 2.388 / 3.180 | 143/144 | 66/66 | 90 / 2 | 156.63 / 127.24 |

All 18 visits restored the expected card. All showed zero playback flags within 1.990 s of Back. No black captures, missing segments or duplicate completed indices within a visit. The server counted connections closed before the response finished. Those counts alone cannot identify why a request stopped. The observer saw eight failed sink releases on 170 and none on 177 or 198.

On the first 2,180 ms visit to 198, the audio flag was absent at 4.077 s from readiness. The video and media flags remained present. Picture changes do not verify sound. At that delay, the two starts on 170 took 5.180 and 6.289 s. They took 3.149 and 3.171 s on 177. The extra metadata transfer on 170 introduced a separate wait before requesting the playable range. The exact speedup depends on the stream and network.

Keep the [initial fragment reuse and earlier Back](#live-startup-and-exit-changes), the existing initial seek, one lookahead on eligible Original streams, eight seconds ahead, four behind and the five-second quiet period. The [rapid switching regression](#when-to-start-live-prefetch) remains open. Deferring prefetch did not provide a repeatable reduction and offered little benefit on the delayed input. No shorter timer, extra forced collection, allocator tuning, experimental buffer removal or new runtime is included.

## Release 1.0.2 builds 178 and 179

On 2027-01-01 UTC, prepared [Viewer 178 and Full 179](https://github.com/yichuan-huang/bilibili-vega/releases/tag/v1.0.2-builds-178-179) from the four [original packages and SHA-256 digests](#local-packages-178-and-179). The application source is `3167ffa1dd3863ee0e8e28404b5851c398aece3f`. [The verification commit](https://github.com/yichuan-huang/bilibili-vega/commit/fb86bb199d82ba8d739fd35d2173bda21e323444) records the simulator results. The tag also includes updated download instructions, default build numbers and release link tests. The application and dependencies are unchanged. The new tag distinguishes this release from [build 154](#release-102-build-154) without changing the version embedded in the tested packages. Both editions share one app ID. In-place switching between editions was not tested.

- **Local checks.** On Apple Silicon macOS with Vega SDK 2.0.15159, used a separate `git archive` of the application revision for each profile. Staged the viewer with `VEGA_PROFILE=viewer node tools/stage-viewer.cjs` in its disposable copy only. Regenerated notices there and in the full copy. Ran `sh docker/verify.sh "$package" "$target" 1.0.2 "$number"` with the matching profile and host SDK for ARMv7 and AArch64. All four passed VPT third-party validation, manifest, ABI, module, notice and 16-entry SHA-384 checks. The binaries were neither rebuilt nor renamed.
- **Release assets.** Uploaded exactly four packages and four companion checksums to the draft. Matched GitHub's filenames, sizes and SHA-256 digests to the originals. Downloaded every draft asset with `gh release download` into an empty directory, compared all eight with `cmp` and passed `shasum -a 256 -c *.sha256` for all four packages. No private controls, diagnostics or raw logs were included.
- **Regression checks.** The first `sh docker/check.sh` run failed the installation guide test. It expected only the two full packages for build 154. Set the defaults in `docker/build.sh` to 178 for Viewer and 179 for Full. Checked both defaults, both explicit `BUILD_NUMBER` overrides and rejection of an unknown profile. The guide test now checks both package names per platform and all eight download links in each language. The second run passed both type checks, formatting and all 188 tests with no skips. `node --require ./tools/register.cjs --test tools/mp4-seeks.test.cjs` passed three additional FFmpeg checks.
- **Scope.** The playback evidence below comes from the same AArch64 binaries. Publication did not involve another playback run, an account action or a physical installation. ARMv7 has package checks only. The [remaining work](#handoff-after-live-switching-tests) includes background memory and intermittent live playback interruptions.

### Local packages 178 and 179

On 2027-01-01 UTC used fixed archives of `3167ffa1dd3863ee0e8e28404b5851c398aece3f` for both editions. The source tree equals `232a25b` after reverting the extra initial seek change. The local controls 170 and 177 exercised the earlier and current playback code respectively with synthetic cards and stream routing. **Only the four files below use the ordinary product sources in this round.** They have no injected media endpoint or memory probes. They share the 1.0.2 version and app ID. These four files were later selected for the [release](#release-102-builds-178-and-179).

- On Apple Silicon, macOS 27.3 with Node 24.24.0, ran `npm run typecheck`, `npm run format:check`, `npm test`, `npm run test:client`, `npm run test:soak` and `npm run test:viewer`. Passed all 19 + 126 + 39 + 4 tests. The type gate matched the existing 44 vendor diagnostics. With FFmpeg 8.0, `node --require ./tools/register.cjs --test tools/mp4-seeks.test.cjs` passed all three additional checks. Shell syntax and `git diff --check` passed.
- Ran `sh docker/check.sh` with the locked dependencies. All 188 tests passed without skips. Both profiles passed strict application type checks. The isolated viewer stage kept its own module graph.
- Used the [documented Docker commands](../README.md#check-and-build) serially with SDK 2.0.15159 and Amazon Shaka 4.16.13-r1.2. Each target used a separate, initially empty output directory. The SDK repeated the Async Storage and W3C Media version metadata warnings and skipped module lineage checks for Cookies and React Native Kepler, plus SVG in full builds. No dependency or gate changes to suppress those messages.

| Filename under `dist/` | Package bytes | Hermes bytes | Native library bytes | SHA-256 |
| --- | ---: | ---: | ---: | --- |
| `bilibili-vega-viewer-1.0.2-178-armv7.vpkg` | 1991099 | 2149262 | 653288 | `eff47840b4e0212902135e79eb483c31e24985509d8baec40e42fae3a1d39bd5` |
| `bilibili-vega-viewer-1.0.2-178-aarch64.vpkg` | 2027682 | 2149302 | 847296 | `baeff33bacf509d292ec6b78d0c3b352f3ee17d412339b235a75661351ae7170` |
| `bilibili-vega-1.0.2-179-armv7.vpkg` | 2311858 | 2557086 | 719920 | `f1b37425f5fe25b56d4f334a70d58628c3cd2c9feb7944a51082205e6c12f618` |
| `bilibili-vega-1.0.2-179-aarch64.vpkg` | 2347213 | 2557090 | 942256 | `c71d67440d625b71ff9135a77c874bde61b0cc74f5f937e2e0f13a571a3fa93e` |

All four passed Docker VPT validation and the project verifier, including 16 SHA-384 entries per package, manifest, ABI, packaged notices, Hermes and native modules. Repeated third-party validation and unpacking with the macOS SDK. Confirmed the playback and memory paths and checked for test markers. Viewer includes `libbilimemory.so`. Full retains `libbilicast.so` with both Cast and BiliMemory. The viewer saves 320,759 bytes on ARMv7 and 319,531 on AArch64. Compared the copies in the ignored `dist/` byte for byte, then ran `shasum -a 256 -c` on all four sidecars there. ARMv7 has package checks only. No installation on a physical device or replacement of an existing installation.

### Public CS2 on viewer 178

On 2027-01-01 UTC used the [local AArch64 viewer](#local-packages-178-and-179) on a fresh official simulator. No account, media redirection, SDK probes in the app or running Docker builds. Tested live search, then used Live → Categories → Online games → CS2 and checked the category and live badge before selecting a room. Used default automatic quality. Measured the same app instance throughout. Kept only numeric samples and aggregate counters for offline replay.

- **Continuous session.** The seven library readings over 30 s had median PSS 133.44 MB. The first of two consecutive complete media states arrived 3.126 s after OK. After three seconds to settle, all **1,800/1,800** scheduled one-second samples showed the app in front with audio, video and media active. The largest sample interval was 1.064 s. All **30/30** pairs of central grayscale images taken two seconds apart showed movement. There were no black captures. PSS median / nearest-rank P95 / sampled maximum was **182.60 / 183.56 / 183.56 MB**. Successive five-minute medians were 180.69, 181.15, 181.53, 182.64, 182.99 and 183.14 MB.
- **Home.** The first background observation with all three flags cleared was at 1.976 s. At 58.068 s, PSS was **159.05 MB** and USS 132.25 MB, with zero reported swap PSS and DRM. PSS exceeded the idle library by 25.61 MB and the target by 9.05 MB. Automatic live return took 2.836 s. All 24 further state checks and both picture pairs passed. Back restored the original card, cleared flags by 1.964 s and left 164.87 MB in the foreground after ten seconds.
- **Reopening the same room.** The library median before three additional visits was 165.07 MB. Readiness took 3.350, 2.903 and 2.895 s. The main menu identified HLS on each visit. All 36 state checks, three motion pairs and three returns passed. Foreground PSS ten seconds after Back was 165.91, 169.83 and 173.91 MB. A separate fourth visit confirmed Auto → Original on line 1/2. Back closed Quality, then the main menu, then the player. Media flags stayed active until leaving the player. The fourth visit is excluded from the three timed repeats.
- **Limits.** Across this guest, filtered logs recorded six H.264 creation messages and six transform closes. The 75 pipeline failure messages comprised 24 flush, 48 duration and three render-timing messages, with no observed failed shared-buffer releases. The sampler cannot verify audible sound, dropped frames, exact first-frame time, sync or brief interruptions between samples. The separate [viewer 166 broadcast](#public-playback-on-viewer-166) used a different public stream. Do not attribute a difference between these two broadcasts to the changes.

### Repeating twelve public CS2 visits

Used [the CS2 category protocol](simulator.md#reopening-a-public-cs2-room) on the unmodified AArch64 viewer packages 166 and 178. Rechecked the previous package against its [recorded digest](#local-packages-166-and-167). The completed order was 166, 178, 178, 166. A partial 178 run occurred after the first 166 run. All five guests matched one card by both visible text fields. The menu reported live HLS and the same Super HD tier (超清) on all 48 completed visits. No numeric dimensions were available. This is a different comparison from the longer Original stream above. Even with the same room and tier, these were different intervals of a live broadcast.

Each guest had a fresh library baseline and twelve room entries. Memory columns below use main-process PSS in decimal MB. The idle baseline is the median of seven pre-play readings over 30 s. Each active column summarizes 144 one-second readings. The Back readings are ten seconds after leaving the player. Home is 58 seconds after leaving the library. Each repeat readiness column excludes the initial visit and gives the median / maximum of eleven results in seconds.

| Viewer in order | Idle | Active median / P95 / peak | Back 1 / 6 / 12 | Home PSS / USS | Complete states | Repeat readiness | Observed failed sink releases / transform closes |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 166 A | 119.45 | 174.48 / 178.80 / 179.99 | 151.29 / 165.11 / 169.79 | 169.85 / 143.89 | 144/144 | 2.088 / 2.331 | 7 / 12 |
| 178 B | 122.84 | 174.88 / 182.48 / 183.40 | 156.39 / 164.92 / 177.29 | 177.38 / 147.85 | 142/144 | 2.088 / 2.130 | 0 / 12 |
| 178 C | 123.82 | 177.99 / 183.73 / 186.66 | 155.35 / 171.33 / 176.32 | 176.41 / 146.49 | 142/144 | 1.877 / 2.137 | 0 / 12 |
| 166 B | 122.24 | 176.17 / 182.60 / 184.68 | 154.73 / 168.64 / 174.59 | 174.68 / 144.68 | 141/144 | 1.898 / 2.132 | 12 / 12 |

- **Retention.** Mean Home PSS was **172.26 MB on 166 and 176.90 MB on 178**, a 4.63 MB increase using unrounded readings. Mean increases over the initial library were 51.42 and 53.57 MB, a difference of 2.15 MB. Mean growth from Back 1 to Back 12 was 19.18 and 20.93 MB. Newer code again produced fewer release warnings without reducing background PSS. This result and the [rapid fixture](#when-to-start-live-prefetch) are reasons to keep the memory issue open.
- **Playback.** The 22 repeat starts per build had median / nearest-rank P95 / maximum 2.000 / 2.140 / 2.331 s on 166 and 2.001 / 2.130 / 2.137 s on 178. All 48 picture pairs changed, with no black captures. Each Back returned to the right card and cleared playback flags within 1.987 s. All four guests reopened at the correct card after Home in 0.365–0.375 s. No observed swap PSS or DRM usage.
- **Incomplete states.** Old 166 B lost audio and video flags on three successive samples on visit 11. New 178 B had one such sample on each of visits 3 and 11. New 178 C had two separated samples on visit 7. The general media flag remained present. The additional check just before opening the menu was also incomplete on visit 11 of both 166 B and 178 B. Those extra checks are excluded from the 144 scheduled samples. No position change was requested by the remote. Only the four affected visits had an observed native `seekWithRate` message. The filtered observer recorded one native initialization per visit and twelve media transform closes per guest. Re-initialization within a visit was not apparent. Log counts are incomplete and cannot prove decoder destruction or the reason for each stall.
- **Incomplete run.** In the first 178 attempt, visits 1 and 2 passed 24/24 samples, two picture checks and both returns. On visit 3 the test's extra pre-menu assertion failed. It had required all three flags and the foreground state simultaneously. The scheduled samples for that visit had not yet been saved. There was no process restart. Eight subsequent checks and another 36 timed samples were complete on the same player. All nine follow-up picture pairs changed and Back worked. Preserved the two visits and follow-up readings separately. For later runs the observer recorded individual flags and the extra pre-menu check. It continued only in the foreground. No client or playback change between runs.

### Matched guest video on 178 and 179

Selected the same public on-demand video in Popular on two fresh AArch64 guests. Matched the duration and both card fields locally. The catalog showed the casting entry only on 179. No sender connected. Each guest played the video twice, with Home during the second visit. The automation sampled seven idle library readings over 30 s before the first entry, then 24 active readings per visit after a three-second settling period. Main-process PSS in decimal MB except the Home USS column.

| Edition | Library median | Readiness 1 / 2 (s) | Active median / P95 / peak | Home +58 s PSS / USS | Back 1 / 2 at 10 s |
| --- | ---: | ---: | ---: | ---: | ---: |
| Viewer 178 | 100.91 | 2.539 / 2.335 | 153.36 / 158.71 / 159.09 | 148.95 / 119.24 | 146.06 / 156.57 |
| Full 179 | 107.06 | 2.397 / 2.375 | 157.64 / 163.06 / 163.38 | 152.57 / 123.06 | 150.88 / 159.65 |

Both passed 48/48 playback checks and all four motion pairs. The first observations in the background with all flags clear were at 0.911 and 0.925 s. On warm return, both waited at the resume prompt with zero media flags after four seconds. Only OK continued playback. Both then passed 12/12 playback states and one moving picture pair. The sampled media clock continued above 50 s. No black captures. Filtering the SDK messages across these video visits yielded four observed buffer release failures on viewer and three on full. Earlier live shutdown does not apply to VOD.

The first focus query at each ten-second Back check failed to match the expected card. The bounded retry found the correct card in all four cases within six more seconds. In an additional check each guest produced ten consecutive empty trees, then exposed the expected card again. A Right and Left sequence moved away and returned to that card on both guests. Record the immediate focus results as inconclusive. This does not establish a measured navigation delay.

The viewer reading was 3.62 MB lower at Home in this pair. Its library baseline was also lower. One video per build does not establish an edition saving or a general pass under 150 MB. The preceding [continuous live](#public-cs2-on-viewer-178) and [repeated live](#repeating-twelve-public-cs2-visits) checks on the viewer both exceeded the target.

### Full edition CS2 check

On another empty guest, used full 179 with default settings and no casting sender. The same CS2 room matched both card fields. All twelve visits showed Super HD over HLS. Used the [same repeat protocol](simulator.md#reopening-a-public-cs2-room) as the viewer series. The first start took 2.338 s. The next eleven had median 2.042 s and maximum 2.154 s. All twelve picture pairs changed without a black capture and all twelve Back actions restored the correct card. Media flags cleared within 1.977 s. The return from Home found the original card in 0.368 s.

Of 144 scheduled samples, 139 had all flags. One sample on visit 2 lacked the audio flag. Three on visit 5 and one on visit 12 lacked audio and video flags. The extra pre-menu check was also incomplete on visits 2 and 5. The same three visits had native seek messages. There were twelve observed initializations, eleven transform closes and no failed sink release messages. These observations do not settle the lifetime of the last native resource.

Median idle PSS was 128.07 MB. Active PSS median / P95 / peak was 184.64 / 190.31 / 191.08 MB. Back 1, 6 and 12 left 161.43, 176.14 and 181.68 MB. At Home +58 s, PSS was **181.73 MB** with 151.33 MB USS. This one full run was 4.83 MB above the [two viewer 178 runs](#repeating-twelve-public-cs2-visits) on average, with a 4.74 MB higher starting point. The increase from the library to Home was 53.66 MB on full and 53.57 MB on viewer. Removing the extra features reduced the starting footprint in these guests. The rise over repeated visits persisted in both editions.

### Handoff after live switching tests

The last application commit is `3167ffa1dd3863ee0e8e28404b5851c398aece3f`. The [local packages and digests](#local-packages-178-and-179) are for that source. Build 178 is the viewer profile for watching videos and live streams without danmaku, live chat or casting. Full 179 is the default build. The four packages and their checksums remained local until the [release checks](#release-102-builds-178-and-179). During this round no hardware installation, replacement, sign-in or account action took place. All disposable simulator guests stopped, the connection closed and both host services exited. The SDK reported no running virtual device, connected simulator or remaining emulator.

On the development machine, the ignored `dist/cycle-study/` directory contains 131 anonymous observation sets, 18 Python analysis scripts and a local guide. The 150 entries all passed checksum verification. SHA-256 of `SHA256SUMS` is `8bb3a0c07acdee717e5af2ba98c46b47d28be35dca73f5063192bac5ec44cbc9`. Replayed every script with Python 3.9.6 from that directory.

```sh
shasum -a 256 -c SHA256SUMS
for analysis in *.py; do python3 -B "$analysis" || exit 1; done
```

For a local chart use `python3 -B curves.py --html ../live-exits.html` with an unused filename. The report verifies the grouped results and keeps diagnostic measurements separate. Checked its five scenarios, per-visit slider, individual traces and values at desktop and 390 px widths. Neither the evidence folder nor the report is part of the repository. A fresh checkout can repeat the [controlled experiments](simulator.md#isolating-repeated-live-exits) and the [public protocol](simulator.md#reopening-a-public-cs2-room).

**Next measurement.** The main unresolved cost is the native memory retained after starting video, especially across the first dozen entries. Equal media writes, paused startup and track separation point to first-frame processing. The [wrapper and descriptor counts](#tracking-the-same-objects-across-36-alternating-entries) do not show accumulating open SourceBuffers. They cannot rule out private decoder or allocator retention. Prioritize a supported allocator trace with native call stacks across the first frame and shutdown. Compare the first, twelfth and thirty-sixth returns and separate allocations still in use from free pages that remain resident. See the [simulator profiler limitation](#trimming-before-media-detach) before repeating the work. Recheck rapid switching and the intermittent native seeks on fixed media. Keep the current TypeScript and C++ boundary. Go or Rust would not change allocation policy inside the SDK. See [language choice](../Architecture.md#language-choice-for-memory-work). Hardware performance, actual budget enforcement, audible output, frame pacing and paid-account quality parity remain unverified. Await separate permission before any device installation.

## Minimal live player and allocator reuse

Started from public main `5b3ef46388186eaf91248b7fc016ee6d8098209a` on `perf/minimal-player-memory`. The shipping viewer was 178. Fetched origin and upstream separately. Used macOS 27.3 on Apple Silicon, Vega SDK 2.0.15159, a fresh empty AArch64 TV simulator per run, and Appium 3.9.1 with Vega driver 4.0.4. No physical device, existing app replacement, login or social writes. The [minimal player procedure](simulator.md#minimal-live-player-comparison) keeps fixture responses, host services, test players and diagnostic code in separate private copies.

From each archived copy, substituting its build number for N, used

```sh
docker compose run --build --rm -T -e VEGA_PROFILE=viewer -e VEGA_TARGET=aarch64 -e BUILD_NUMBER=N build sh docker/build.sh
```

The following private builds passed strict application type checking with 44 known vendor diagnostics, VPT, architecture, 16 package entries and SHA-256. These builds cannot be distributed as clients.

| Build | Extra code in private archive | AArch64 SHA-256 |
| --- | --- | --- |
| 201 | Fixture grid or a single button opening the ordinary viewer player | `865ce5b49345117e557f46d166bd412e1075b22c04b0d6ffbb01161091a74a98` |
| 202 | Two more paths using a surface with Shaka or a fixed fragment sequence with MSE | `5aa378efbee6136429ff4c1bb5db20c23589b4d087c2844d009061523e4c266c` |
| 204 | Read-only allocator and residency snapshots, followed by a separate reuse test after Home | `5b8ae72164ed8d1fc95c24ed8d3cfaa58e651b5bfc4658dc6e3231ea3f9367c2` |
| 205 | One allocator intervention after the sixth ordinary cleanup, with before and after readings | `7bdf74fd91e231cb2e942d5372102c8c8cc49e9e2cc0a1a51bb5bcbfe8fd64ed` |
| 206 | Repeated idle interventions and fixed-input controls without in-app memory measurements | `dcdfe9e631673816d15dd53b338da91b87e13e9bee73fa513014e5083645037f` |
| 207 | Synchronized snapshots before, during and after allocation in the quiet library | `51201aa85589234c0696cead50b85a4f1d440914e8a43c14e2469d218efe101a` |
| 208 | External measurements of small aligned allocations with elapsed times exported on warm return | `2cf1bcdb90b66728f1ba1af129afb58f04431f555233b3d78ae4ed181275d49a` |
| 209 | One staged experiment on the twelfth ordinary return, plus a trim-only control | `e42d903e558896226b8ebfdf61526472df2b80d9b3bffd6a5c874bcba0690310` |

### Startup and focus checks

The single-button pilot on 201 left 124.07 MB at Home +10 s and +58 s after one play. Exclude it from repeat comparisons. On 202, launching the minimal HLS configuration with `vlcm debug`, Heaptrack and an extended timeout failed to reach the foreground. It remained absent from the resource manager through 25 seconds and the component showed idle on follow-up. No usable playback allocation stacks. After clearing debug mode, the immediate launch command failed. The SDK launch succeeded on the same guest. That player showed motion, all three media flags and the original button on Back. Keep this check separate from the timed guests. See the [earlier profiler limitation](#native-heap-investigation).

Two incomplete attempts lost the focused item in the automation tree after the fifth Back with the ordinary single-button player on 201 and after the fourth Back with fixed fragments on 202. A subsequent fixed-input attempt completed six plays and 72 full media checks but missed focus on the sixth exit. Its crop contained 3,174 highlighted pixels. The reference was blank, so the observer could not validate the match. Excluded these attempts from Home comparisons. Subsequent single-button runs require a visible initial highlight, check for an explicit focus mismatch and compare the center crop with the focused control if the tree reports no focus. Retain only numeric image differences. On a repeat visit the next OK must also start media.

### First six visits with a minimal surface

Both runs used the same rolling 1080p60 AVC/AAC content, six initialization responses and 66 completed media responses totaling 88,172,790 media bytes. Each visit used indices 5–15. The ordinary grid on 201 had no artwork. The smaller screen on 202 used the same adaptive attachment and native lifecycle without the other player UI or recovery logic. Each row is one guest. All memory readings are main-process PSS in decimal MB.

| Path | Idle | Back 1 | Back 6 | Growth | Home +2 s | Home +10 / +30 / +58 s |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 201 grid and ordinary player | 83.88 | 133.30 | 154.67 | +21.37 | 154.79 | 154.77 / 154.77 / 154.77 |
| 202 button and HLS surface | 80.51 | 125.71 | 151.31 | +25.60 | 151.28 | 151.26 / 151.26 / 151.26 |

Across both runs, 144/144 foreground checks had all three flags and 12/12 picture pairs changed. Media flags cleared by 1.989 s, all twelve returns found the expected focus and reopening the singleton preserved the instance. The 3.51 MB final difference was close to the 3.37 MB idle difference. Both paths reproduced the rise. Use a same-package repeat before attributing a saving to the UI.

### What remained after quiet cleanup

Build 204 used the six-card grid without artwork and the ordinary HLS player. All 72 scheduled samples had the audio, video and media flags. All six pairs showed motion and Back restored the original card each time. The external observer recorded 159.22 MB PSS and 129.27 MB USS 58 seconds after Home. Do not compare absolute diagnostic PSS with a release package.

The following measurements came from the app 2.2 seconds after the normal quiet-library cleanup on each visit. They agreed with external Back +10 s PSS within 0.13 MB. Units are decimal MB. Each change uses unrounded KiB. Rows overlap.

| Main process | First Back | Sixth Back | Change |
| --- | ---: | ---: | ---: |
| PSS | 138.66 | 159.24 | +20.58 |
| Anonymous PSS | 58.56 | 79.21 | +20.66 |
| File PSS | 80.10 | 80.03 | −0.08 |
| Shared memory PSS | 0.00 | 0.00 | 0.00 |
| Secondary heap PSS | 32.21 | 50.44 | +18.23 |
| Allocator bytes in use | 28.08 | 31.19 | +3.12 |
| Direct allocator mappings | 2.23 | 2.23 | 0.00 |
| Total space reported free by the allocator | 28.36 | 83.37 | +55.01 |
| Secondary heap PSS with consistent residency and dirty counts | 19.82 | 37.97 | +18.15 |
| Resident pages overlapping estimated free ends in that subset | 7.87 | 24.54 | +16.67 |

All six cleanup samples matched 31 secondary heap sizes. For 30 of 31 mappings each time, the count of resident pages agreed with PSS and private dirty bytes. Excluded the other mapping from the free-end estimate. For equal extents, used only the common interior and skipped a page for metadata. The allocator can count nonresident space as free. Overlap gives neither the ownership of a page nor a guaranteed saving. See the [mapping checks](simulator.md#checking-the-same-heap-pages-across-returns).

The process had 60–64 threads during playback, 50–51 at asynchronous release completion and 42 at all six cleanup samples. The first counter counted only descriptors matching `memfd:` and found none. It cannot reproduce the [broader descriptor count](#tracking-the-same-objects-across-36-alternating-entries). Several readings taken while the first large append was running disagreed with the mapping totals. One first reading on reactivation was also 17.64 MB below the next, less than 15 ms later. Exclude those transient readings from any claim of reclamation.

### Can ordinary allocations reuse those pages?

Only after the 58-second measurement and reactivation, requested a 16 KiB allocation and a 2 MiB allocation on each of 14 short-lived threads in 204. Kept the allocations alive concurrently. Used [mincore](https://man7.org/linux/man-pages/man2/mincore.2.html) on whole pages inside the new 2 MiB allocations. The probe neither read the contents nor requested any page discard. It joined every thread and freed the allocations. Of those allocations, **8.35 MB was already resident**. The small allocations identified distinct prior heap regions containing 10.34 MB of estimated resident free ends. The two quantities measure different things. This supports allocator reuse. It cannot identify the allocating function or prove a decoder leak. No artificial allocations are part of the release.

### One idle allocator experiment

Build 205 tested whether some of the top free space could be returned using [the allocator's own trim operation](https://man7.org/linux/man-pages/man3/malloc_trim.3.html). The [glibc 2.35 implementation](https://github.com/bminor/glibc/blob/glibc-2.35/malloc/malloc.c#L4616-L4678) can process free chunks in bins. Holding a neighboring allocation may temporarily keep a free chunk separate from the end of the heap. This depends on the allocator, thread assignments and allocation history.

After the sixth quiet cleanup, delayed the extra operation by 1.15 seconds. In one guest each of twelve temporary workers requested 2 MiB and another 768 KiB. Each freed the first block while retaining the second until an ordinary trim completed. Released the remaining blocks, joined the workers and trimmed once more. The comparison guest called trim twice at the same point with no workers. No process settings changed and only the allocator could release pages. Measured elapsed time around the intervention, then sampled immediately and 1.2 seconds later. Each worker used the C library's allocation and release functions. A diagnostic check counted the residency of whole pages in the first allocation while the worker owned it.

| Build 205, decimal MB | Before | Immediately after | After 1.2 s | Within-call change | Elapsed | Home +58 s |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Twelve workers | 153.37 | 149.81 | 149.81 | −3.57 | 6.349 ms | 149.90 |
| Two extra trims alone | 158.70 | 158.69 | 158.69 | −0.01 | 0.570 ms | 158.77 |

The worker run lost 3.57 MB of anonymous PSS and 3.72 MB of secondary heap PSS. Estimated resident free ends fell by 3.69 MB. Allocator bytes in use rose by 0.01 MB. External PSS changed from 153.36 to 149.79 MB between the six- and eight-second Back samples. The two guests already differed by about 5.3 MB before the intervention. Their 8.87 MB difference after Home overstates the evidence for this method.

The two completed guests had 144/144 full media states, twelve moving picture pairs and the same transfer sequences. Memory-backed descriptors, including shared memory and DMA buffers, went from 67 to three on all twelve visits. In the comparison guest the observer validated three missing focus readings using the calibrated card. A previous comparison attempt stopped at the third exit with no focused item in 24 polls before adding that card check. Excluded it from the totals. No measurements here establish that worker creation is safe for the TV or that it will reliably bring PSS below the target.

### Repeated idle cleanup in the viewer

Build 206 used the ordinary six-card grid, live player, source selection and retirement path. After each completed five-second quiet cleanup, the private treatment ran eight short-lived workers. Each allocated either one 2 MiB block beside a 768 KiB block or four 768 KiB blocks beside a 1 MiB block. The first blocks were released while the neighbor was still held. The caller asked the allocator to trim, allowed the workers to release the neighbors, joined them and trimmed again. The reference path had no extra calls. For the treatments the app saved timings and completion counts in memory and exported them only on reopening after the final background sample. No measurements of process memory from within this package.

| Six visits, decimal MB | Library | Back 1 | Back 6 | Growth | Home +58 s | Active peak | Extra time median / max (ms) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Ordinary cleanup | 88.75 | 134.44 | 151.59 | 17.15 | 151.70 | 181.33 | — |
| One block and neighbor | 84.62 | 129.00 | 144.99 | 15.99 | 145.13 | 173.29 | 1.474 / 2.066 |
| Four blocks and neighbor | 88.48 | 135.37 | 149.53 | 14.16 | 149.64 | 177.99 | 1.772 / 2.864 |

All 216 playback observations had audio, video and media flags. All 18 picture pairs changed, each Back restored the selected card and each guest returned to the same instance after Home. Each guest received the same 88,172,790 media bytes. All 96 requested workers started and finished without a reported allocation or synchronization error. The baseline difference accounts for much of the apparent advantage of the second row. These six-visit samples include neither the instantaneous cost of allocating the blocks nor enough repetitions to select a product change.

### Cost of holding temporary allocations

Build 207 paused all eight workers while sampling the heap, process mappings and high-water counters. It repeated the single 2 MiB block and neighbor treatment above. The second configuration kept four 64-byte allocations with 1 MiB alignment per worker through the first trim. It requested alignment through `posix_memalign`. Both used a 256 KiB stack attribute. Samples covered the ordinary cleanup result, simultaneous ownership, initial frees, the first extra trim, joining and final trim, and 1.8 seconds of settling. These diagnostic barriers and synchronous reads took the measured operation to 25.70–31.48 ms. Exclude those timings from normal playback comparisons.

| Six visits per guest, decimal MB | In-use plus direct increase while held, median | Held PSS increase, largest observed | Held virtual increase, largest observed | Settled PSS change, median | Library | Back 1 / 6 | Home +58 s |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Block with neighbor | 23.08 | 0.16 | 4.85 | −0.70 | 83.77 | 127.07 / 145.64 | 145.73 |
| Small aligned blocks | 0.01 | 0.36 | 2.62 | −1.40 | 88.63 | 135.15 / 153.19 | 153.27 |

All 144 playback samples, twelve picture checks, original-card returns and transfer checks passed. The allocator and mapping checks reported no errors at the six synchronized stages. The two PSS sources differed by at most 0.14 MB. The thread counts returned to their starting values. No sampled operation raised the process RSS or virtual high-water mark set during earlier activity. A snapshot can still miss a brief peak.

The decreases from immediately before the operation to the settled reading were 3.60, 1.13, 0.73, 0.67, 0.20 and 0.18 MB for the first guest. For the second they were 3.29, 0.15, 0.41, 7.08, 1.26 and 1.54 MB. The decreases were in anonymous pages. In the second guest, 5.58 MB of the fourth decrease had already occurred when the aligned allocations were held. The estimated resident free ends after the last cleanup still accounted for 17.79 and 19.31 MB. Adding the per-call decreases would double-count pages that can be reused at the next visit. Compare final background measurements and growth across fresh guests instead.

### Same-package minimal player results

Ran the [minimal live comparison](simulator.md#minimal-live-player-comparison) on six fresh guests with the same viewer 206 package. No additional allocation or trim treatment on these paths. Each row includes six initialization responses and exactly 66 complete media responses, indices 5 through 15 on each visit, 88,172,790 media bytes per guest. Each adaptive path made 54 playlist requests. The direct paths used a single multiplexed SourceBuffer with no playlist or Shaka activity. One used an XMLHttpRequest with an ArrayBuffer response, the other used `fetch` and `arrayBuffer()`. The last guest requested all six 480 × 268 JPEG covers before playback.

| Path, decimal MB | Idle | Back 1 | Back 6 | Growth | Home +58 s | Home minus idle | Playing peak |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Six cards without artwork, ordinary viewer | 88.75 | 134.44 | 151.59 | 17.15 | 151.70 | 62.95 | 181.33 |
| One button, ordinary viewer | 80.48 | 130.47 | 148.51 | 18.04 | 148.45 | 67.96 | 178.44 |
| One button, minimal surface with Shaka | 75.12 | 115.71 | 138.44 | 22.73 | 138.38 | 63.26 | 161.91 |
| One button, direct append via XMLHttpRequest | 80.27 | 121.85 | 140.18 | 18.33 | 140.14 | 59.87 | 176.11 |
| One button, direct append via fetch | 80.59 | 119.23 | 143.91 | 24.68 | 143.84 | 63.26 | 172.58 |
| Six cards with artwork, ordinary viewer | 93.04 | 144.09 | 162.66 | 18.57 | 162.76 | 69.72 | 187.68 |

All 432 scheduled samples had all three media flags and all 36 picture pairs showed motion. Back restored the intended focus every time. On 7 exits the tree omitted focus and the calibrated image check passed. Media flags cleared by 2.002 s. All six Home returns reused the original instance and restored the control.

The single-button and direct-append controls also accumulated memory. The rise from Back 1 to Back 6 remained between 18.04 and 24.68 MB on the four single-button paths. The result reproduces growth without cards, overlays or Shaka. It does not establish a decoder leak. The small direct players use fixed fragments and have none of the viewer's live recovery or quality handling. A single run under 150 MB on one of these paths does not qualify the shipping client.

### How much can be released in one visit?

On private viewer 209, the first eleven visits used the usual quiet cleanup. On the twelfth, measured the result of that cleanup, then held four small aligned allocations on the calling thread. Repeated with groups bringing the worker count to 4, 8, 12, 16, 24 and 32. Each participant held four 64-byte blocks aligned at 1 MiB until the last group finished. The caller issued one ordinary trim at each step. After releasing the blocks, it joined the workers and trimmed again. A second guest ran the same measurements and trims with no blocks or workers.

This tests a possible explanation for the [free space at secondary heap ends](#resident-space-at-the-ends-of-secondary-heaps). The upstream glibc 2.35 [arena selection code](https://github.com/bminor/glibc/blob/glibc-2.35/malloc/arena.c#L751-L905) can reuse an idle arena and share arenas once a limit is reached. Its [alignment code](https://github.com/bminor/glibc/blob/glibc-2.35/malloc/malloc.c#L4532-L4612) can allocate extra space then release the unused prefix. Some free chunks may then be visible to the [trim scan](https://github.com/bminor/glibc/blob/glibc-2.35/malloc/malloc.c#L4617-L4686). A given thread has no guarantee of receiving any particular region. These implementation details may differ across releases and targets.

| Observation in order, decimal MB | Aligned allocation experiment | Same snapshots and trims only |
| --- | ---: | ---: |
| Idle | 88.45 | 88.61 |
| Back 1 / 6 / 11 | 135.63 / 161.07 / 168.91 | 138.63 / 160.25 / 174.45 |
| After ordinary cleanup on Back 12, internal PSS | 170.63 | 171.16 |
| Just after the last join and trim | 143.50 | 171.15 |
| 1.8 seconds later | 143.51 | 171.16 |
| Back 12 at ten seconds, external PSS | 143.49 | 171.14 |
| Home +58 s PSS / USS | 143.47 / 114.40 | 171.24 / 142.21 |
| Total diagnostic time, ms | 89.935 | 81.878 |

Relative to ordinary cleanup in the first guest, internal PSS changed by +0.03 MB on the calling thread alone, then −7.52, −9.62, −11.78, −13.89, −16.96 and −26.83 MB at the six steps. These are cumulative readings on a single guest. The final settled change of **−27.12 MB** was in anonymous pages. File PSS held at 78.88 MB. In-use allocator memory went from 31.72 to 31.73 MB. Direct allocations stayed at 2.23 MB. Allocator arena space grew from 133.74 to 193.85 MB. Virtual size grew by 14.57 MB at the last step and 2.03 MB after joining. The RSS high-water mark did not increase during this test. Further visits are necessary to check the effect of the larger arenas.

**Scope of the result.** The allocator reported 31 secondary heaps but the first guest had 32 candidate mappings. Rejected all per-heap attributions and free-end estimates for that guest. Process-level PSS remained available from the rollup and the external resource manager. The sum of mapping PSS differed from the rollup by at most 0.11 MB in both guests during the experiment. The control had a valid mapping match and 33.08 MB of estimated resident free ends before and after the additional trims.

Both guests received exactly 176,345,580 media bytes over 132 fragments each. All 288 scheduled media states, 24 picture pairs and 24 focus returns passed. Media flags cleared within 2.008 s. Each settled Back reading had 42 threads and three memory-backed descriptors. Both Home returns kept the same app instance. The staged test temporarily used 74 threads. Its result below 150 MB is a diagnostic observation and does not qualify the release. Use fewer simultaneous workers, exclude the barrier measurements, and test the viewer with images, rapid navigation and public streams.

### Reversing the twelve-visit comparison

Returned to build 206 for the [single block and neighbor comparison](#repeated-idle-cleanup-in-the-viewer). Each of four guests had twelve visits with the ordinary viewer, six cards without artwork and the same media responses. Used opposite orders for the two pairs. All four had 132 complete media fragments and twelve initialization responses.

| In order, decimal MB | Idle | Back 1 / 6 / 12 | Growth | Home +58 s PSS / USS | Playing peak | Repeat readiness median / max (s) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Eight workers A | 88.30 | 138.34 / 151.69 / 152.19 | 13.85 | 152.30 / 123.39 | 188.09 | 0.857 / 1.159 |
| Ordinary A | 88.46 | 135.63 / 160.99 / 163.81 | 28.18 | 163.92 / 134.40 | 193.33 | 0.859 / 1.134 |
| Ordinary B | 89.15 | 137.68 / 161.41 / 173.14 | 35.46 | 173.26 / 143.86 | 203.02 | 0.849 / 1.146 |
| Eight workers B | 89.00 | 133.96 / 148.80 / 163.83 | 29.87 | 163.94 / 134.41 | 196.25 | 1.084 / 1.124 |

The paired differences in Home PSS were 11.62 and 9.32 MB. Subtracting the difference in starting points gives 11.46 and 9.18 MB. Mean Home PSS fell from 168.59 to 158.12 MB. Neither treatment run met the 150 MB target. The two ordinary runs differed by 9.34 MB, which limits conclusions from a single guest. The additional temporary demand measured in [the synchronized control](#cost-of-holding-temporary-allocations) is another reason to leave the large block experiment out of the app.

Across 24 extra calls, all 192 workers started without reported errors. Median / P95 / maximum extra elapsed time was 1.582 / 2.072 / 2.235 ms. The 22 repeat starts in each condition took 0.850 / 1.134 / 1.146 s on ordinary cleanup and 0.869 / 1.124 / 1.159 s with the treatment. The second treatment run had several slower starts. All 576 playback samples and 48 picture checks passed. All 48 returns restored focus, 22 by the visual check. Media flags cleared within 1.999 s. All four Home returns found the initial process and expected card.

### Small allocations without the in-process snapshots

Built 208 after 209 from a separate archive of the same revision. This viewer uses the ordinary player and application cleanup. The optional experiment holds four 64-byte allocations aligned at 1 MiB per worker through one trim. Participants release the allocations before joining and the caller trims again. No calling-thread allocations of that shape. Only timing and worker counts are exported on warm return. The regular control has neither the worker calls nor the extra trims.

**Interrupted reference run.** No treatment had run. The first five visits were complete. On visit six, the local origin recorded a gap of about eight seconds between media responses and eight fragments in all. Visits seven and eight each made a second initialization request and repeated some fragment indices. Of the 96 scheduled samples, 78 were complete. The second image on visit eight was black. The test stopped after Back. All eight visits returned to the same card and instance, with zero media flags by 3.974 seconds. The interrupted guest has no background result. Keep the playback failure separate from the matched-input comparisons. The same package in another empty guest passed all twelve visits with the expected 132 media fragments. The cause of the interruptions was not established.

| Build 208 in order, decimal MB | Idle | Back 1 / 6 / 12 | Growth | Home +58 s | Playing peak | Native calls | Extra elapsed median / maximum (ms) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Ordinary viewer | 88.62 | 137.10 / 152.08 / 168.84 | 31.74 | 168.95 | 193.77 | 0 | — |
| Twelve workers on each quiet return | 88.16 | 136.86 / 146.10 / 141.19 | 4.33 | 141.37 | 176.76 | 12 | 2.069 / 3.297 |
| Sixteen on each quiet return | 84.09 | 126.45 / 131.19 / 132.82 | 6.37 | 132.89 | 170.97 | 12 | 2.976 / 3.727 |
| Thirty-two once on Home | 88.04 | 135.46 / 156.94 / 171.15 | 35.69 | 138.47 | 198.60 | 1 | 17.577 / 17.577 |
| Sixteen every third quiet return and on Home | 89.61 | 137.07 / 141.82 / 149.14 | 12.07 | 147.66 | 181.05 | 5 | 3.195 / 17.471 |

All 720 scheduled media observations, 60 motion pairs and 60 focus returns passed, including 18 returns with visual confirmation. No incomplete responses. Each guest received 176,345,580 media bytes. All 448 requested workers started with no reported errors. The last row's four library operations took 2.463–3.506 ms. Its final background operation took 17.471 ms. A deadline on starting workers or waiting for arrivals does not bound total elapsed time through thread joins.

At twelve visits the two per-return treatments reduced Home PSS by 27.58 and 36.06 MB relative to this reference. The second began 4.53 MB lower. The one-time intervention had little effect on earlier accumulation in the library. These are single trials without images. Evaluate the per-return approach with a bounded start interval, ordinary allocator fallback, no active playback and the original five-second input guard. Keep optional work out of the full edition, video playback and the memory-warning callback.

### Viewer cleanup candidate

Application commit `d431b0df4b6c8b660e0f8482caef2a3f7399d602` uses a [viewer-only native helper](../Architecture.md#viewer-live-cleanup) when an actual live session has retired. It waits for existing library inactivity or for the background release promise. The first candidate calls the helper only when the final ordinary trim reports progress. It has a ceiling of 16 workers and a 10 ms start and arrival window. It never runs on a memory warning. The full profile still uses ordinary trimming. No changes to track selection, player buffers, image quality or decoder lifetime.

The new viewer assertions failed on the old implementation. Corrected the test fixture to exercise a retired player. The first `sh docker/check.sh` after implementation reported TS2345 for a nullable media value captured by a callback. Reading that value inside the callback after cancellation checks fixed the type error. The repeat passed formatting, strict types with the existing 44 vendor diagnostics, 191 Node tests across the four suites (19, 126, 39 and 7) and the new Linux C++ checks. The linker wrappers simulate failed and partial starts, allocation failure and slow workers. They check release and join counts, the stack attribute, alignment and upper bounds. Ran these additional checks successfully, including three MP4 seek cases.

```sh
node --require ./tools/register.cjs --test tools/mp4-seeks.test.cjs
xcrun clang-format --style=Google --dry-run --Werror native/LiveMemory.cpp native/LiveMemory.h native/BiliMemory.h tools/live-memory.test.cpp
```

Built each from a new archive of that commit with the [AArch64 command](#minimal-live-player-and-allocator-reuse), using `VEGA_PROFILE=full` for 212. Application type checks, package validation, architecture, 16 entries and SHA-256 passed. Confirmed the packed memory library in 211 references `posix_memalign`, `pthread_create` and `malloc_trim`. Keep 210 and 213 private.

| Build | Application path | AArch64 SHA-256 |
| --- | --- | --- |
| 210 | Viewer with a local catalog, a fixed media origin and a switch to suppress only the additional live hint | `11f959533cea962325095c76d8e5b90894f252d7a2725ed5d3b9bef1757428eb` |
| 211 | Viewer, unmodified archive | `e1b9efdda8deb5f2591b26e04beb55774865b72db9f01af1865d1f3abc59f387` |
| 212 | Full, unmodified archive | `50b868a7da903e6314196f2958dd732aba4feecdd237d90771da248901bd9aa1` |
| 213 | Viewer with numeric snapshots on the public playback path and four extra diagnostic passes after the background observation | `46f5b9b05cff7e36ad1c23fcdb7bbfeb0f2c3784aee969c6b70c266cff3d00e3` |

### Public CS2 interruptions and control

Selected an accessible live card in CS2 as a guest. Matched its visible text fields across guests and checked for the same tier and live HLS in the player menu. These are time-varying streams. Neither the exact media bytes nor the line can be held constant. Count three active flags only when the resource manager reports audio, video and media together. Inspect two independent pictures during each visit. A motion check cannot establish continuous frame pacing or audible output.

* On 211, a first visit had motion and 10/12 complete samples. Two lacked the audio flag. The UI tree missed focus on Back. A later check confirmed the original card in the same instance. Stopped the series. Subsequent runs can also confirm focus using a visible initial card highlight, at least 92% of its highlighted border count, a mean luminance change of at most 2 levels and no conflicting focused control.
* A separate Home test in that same instance had 13/24 complete samples during the first play and 24/24 during the second. The other eleven had only the generic media flag nine times and no media flags twice. All three picture pairs changed. Direct Home on the second play left 162.20 MB PSS and 132.61 MB USS at 58 seconds. Live playback resumed automatically in 1.307 seconds with 12/12 complete samples. Both exits restored focus. Exclude this mixed history from the twelve-visit comparison.
* In a fresh guest, published viewer 178 had 144/144 samples, 12/12 moving picture pairs and 12/12 returns to the card including three visual checks on Back. Median idle PSS was 122.85 MB. Back 1, 6 and 12 left 157.60, 170.76 and 178.08 MB. At Home +58 seconds PSS was 178.17 MB and USS was 148.50 MB. The repeat start median / maximum was 1.812 / 2.056 seconds. The same instance returned with its card focused.
* A second fresh 211 guest started at 123.26 MB. The first five visits ended at 155.74, 158.67, 160.08, 160.94 and 162.18 MB. Of 60 samples two lacked the audio flag. The sixth pre-menu check remained incomplete through the short retry window. Its original twelve observations were not saved. Without another launch, a follow-up had 15/15 complete samples, motion and the original card on Back. The next six visits had 72/72 complete samples, motion on every pair and all six focus returns. Home +58 seconds left 174.24 MB PSS and 144.05 MB USS. The guest has no uninterrupted twelve-visit result.

The public guest journal search also missed the expected start marker. It cannot explain the interruptions. For later trials, retain every scheduled sample even if the pre-menu observation fails, log any additional recovery interval separately for up to forty 0.4 s retries, and stop on persistent interruption. Never substitute the recovery samples for the scheduled ones.

### Public CS2 allocator snapshots

Private 213 ran twelve visits in one new guest with the same visible card and tier. All twelve picture pairs changed. All exits cleared the media flags by 1.976 s and returned to the card. Of 144 scheduled observations, 138 were complete, four lacked audio and two had only the generic media flag. On visit three the separate pre-menu sample lacked audio. The next check at 0.460 s was complete. Repeating the measurements with an ordinary archive is necessary because the diagnostic reads process counters.

| Decimal MB | Before first entry | After first quiet cleanup | After twelfth quiet cleanup | At warm callback before rendering |
| --- | ---: | ---: | ---: | ---: |
| Main PSS | 122.93 | 154.78 | 168.97 | 169.08 |
| Anonymous PSS | 61.92 | 70.06 | 83.75 | 83.91 |
| File PSS | 61.01 | 84.72 | 85.22 | 85.17 |
| Allocator bytes in use | 31.82 | 41.53 | 43.62 | 42.15 |
| Direct allocator mappings | 13.66 | 2.23 | 2.23 | 2.23 |
| Arena space including free capacity | 36.99 | 58.75 | 110.65 | 110.65 |

PSS rose 14.18 MB from the first to the twelfth return. Anonymous PSS rose 13.69 MB, file PSS 0.49 MB and allocator bytes in use 2.09 MB. Direct mappings stayed at 2.23 MB. Three memory-backed descriptors remained at each quiet checkpoint. The external observer measured **168.98 MB PSS / 139.09 MB USS** at Home +58 s. The differences between external PSS and the settled internal snapshots were at most 0.08 MB in the library and 0.10 MB on warm return. Values in the table overlap. All 81 observations had at least one mapping where residency, private dirty memory and PSS disagreed. Excluded attribution across individual heaps. The maximum difference between summed mappings and process PSS was 0.18 MB.

The final ordinary trim reported progress on all twelve exits. The following helper ran for a median 3.358 ms and a maximum 4.579 ms. Across its paired snapshots the median PSS change was −1.92 MB. The arena extent and RSS high-water counter did not change. Virtual size rose by 5.24 MB during each pair and fell again between visits. From the first to the last settled library snapshot it fell by 7.04 MB. On warm return four additional passes before rendering changed PSS by −3.44 MB in total. The last two saved no additional anonymous memory. These four passes were only diagnostic and came after the external Home measurement. They do not count toward the background result.

### Public CS2 on the first viewer candidate

These are the three complete ordinary-archive runs, in order, from the same card and tier. The [interrupted attempts](#public-cs2-interruptions-and-control) and private 213 are separate. Measurements include the quality menu and do not change the selected tier. PSS and USS are decimal MB. Start time is the first of two consecutive samples with all three flags.

| Viewer | Idle | Back 1 / 6 / 12 | Growth | Home +58 s PSS / USS | Active median / P95 / peak | Complete samples | Repeat start median / max, s |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Published 178 | 122.85 | 157.60 / 170.76 / 178.08 | 20.47 | 178.17 / 148.50 | 179.94 / 184.64 / 185.21 | 144/144 | 1.812 / 2.056 |
| Candidate 211 | 121.54 | 151.69 / 158.96 / 162.35 | 10.66 | 162.44 / 133.27 | 167.15 / 173.74 / 174.89 | 143/144 | 1.810 / 2.091 |
| Published 178 repeat | 122.84 | 157.39 / 169.32 / 176.80 | 19.41 | 176.96 / 147.06 | 179.65 / 184.84 / 188.06 | 142/144 | 1.822 / 2.083 |

Every visit had a moving picture pair, cleared all three flags by 2.007 s after Back and restored the selected card. Each warm launch returned to the same instance and card. The three missing scheduled flags were audio. On 211, the separate pre-menu checks on visits six and nine regained all three flags after 1.389 and 1.483 s. On the second 178, visits three and eleven did so after 1.396 and 1.415 s. Do not infer continuous audio from these samples. On this 178 the observer had to reconnect after the focus tree stayed empty for 25 polls on visits one, seven and nine. These three gaps exceeded 17 s instead of the usual 11 s. The app instance was unchanged.

The completed candidate run ended 15.13 MB below the mean of the two published runs and 12.44 MB above target. The earlier incomplete guest ended at 174.24 MB after the interrupted visit and the six additional plays. Keep it visible when judging variability. This prevents treating a single stronger result as a reliable bound.

### Smaller alignments on the public path

Used the [public diagnostic protocol](simulator.md#measuring-viewer-cleanup-after-public-playback) on another archive of `d431b0d`. Same build command, type check and 16-entry AArch64 validation as 213. The following private package adds a comparison **after** the last Home reading.

| Build | Private experiment | AArch64 SHA-256 |
| --- | --- | --- |
| 214 | Ten successive alignment and worker tests on warm return, with measurements while holding the allocations | `efed52f2ee339ba3d2831219aa2fdd6ea036dcfa7ee635d74ba5e6e00bdafd29` |

Before the comparison, twelve visits with the same 1 MiB alignment as 211 had 144/144 complete observations, twelve changing picture pairs and twelve returns to the correct card. Idle PSS was 123.07 MB. Back 1 / 6 / 12 left 156.75 / 166.71 / 168.31 MB. Home +58 s left 168.39 MB PSS and 138.32 MB USS. The twelve helper calls took 3.786 ms at the median and 4.258 ms at most.

At warm return, before rendering, internal PSS was 168.45 MB and allocator bytes in use were 42.66 MB. Each row uses 64-byte blocks. The change is from immediately before that row to after freeing the blocks, joining every worker and trimming. Read the rows in order. Every worker started and joined. No reported allocation errors.

| Workers | Blocks per worker | Alignment, KiB | Additional direct mappings while held | Change in PSS, MB | Settled PSS, MB |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 16 | 4 | 1024 | 44 | −0.88 | 167.54 |
| 16 | 8 | 512 | 0 | −5.78 | 161.76 |
| 16 | 16 | 256 | 0 | −1.24 | 160.53 |
| 16 | 32 | 128 | 0 | +0.75 | 161.28 |
| 16 | 48 | 64 | 0 | +3.25 | 164.54 |
| 24 | 16 | 256 | 0 | −3.21 | 161.33 |
| 32 | 16 | 256 | 0 | −0.49 | 160.85 |
| 32 | 48 | 64 | 0 | +6.11 | 166.96 |
| 32 | 4 | 1024 | 80 | −8.97 | 158.02 |
| 32 | 8 | 512 | 0 | +0.84 | 158.83 |

The first row increased direct allocation size by 46.32 MB while held. The second had no such increase and temporarily grew arena space by 35.45 MB. The last two rows used 75 live threads at the measurement point. PSS fell by 9.62 MB overall, all in anonymous pages. Arena space ended 82.11 MB higher, virtual size 3.21 MB lower and the RSS high-water counter unchanged. The measured release effects depend on what the preceding rows did. The 32-worker and large block-count paths are diagnostic only. Test smaller alignments with fewer allocations per worker on fresh guests.

### Effect of the library on the public viewer

Two diagnostic archives of `d431b0d` retained the same worker and allocation counts as 211 but changed alignment to 512 KiB. They also measured the extra work after the library unmounted on Home. Once the decoded image clear completed with the application still hidden, they requested ordinary trim, one collection with trim and the additional live helper. Capture the final external reading before resuming. As in 213, four more calls ran before rendering the library on the next launch. No extra Home or return-time work in 211.

| Build | Private experiment | AArch64 SHA-256 |
| --- | --- | --- |
| 215 | Ordinary library and the additional hidden cleanup measurements | `41e8a010125d94c3d3d12433942065beb1acb93d4188290f9ecbb66a1a83bb7f` |
| 216 | Same controls with every card image omitted throughout guest navigation | `41bd69c9ae912832049272f20c7062d5f09304a4385e61b549c6a208561aa004` |

Both passed application types and the [AArch64 package checks](#minimal-live-player-and-allocator-reuse). The comparison used the same public CS2 card, HLS and visible tier as the preceding viewers. No overlays or changes to video quality. All figures are decimal MB except the final row.

| Observation | 215 with covers | 216 without covers |
| --- | ---: | ---: |
| Idle PSS | 123.03 | 108.52 |
| Active PSS median / peak | 171.67 / 180.07 | 165.19 / 171.16 |
| Back 1 / 6 / 12 | 156.80 / 163.30 / 166.23 | 151.36 / 154.29 / 155.94 |
| Internal PSS after image clear | 166.33 | 156.03 |
| After ordinary trim | 166.11 | 155.82 |
| After collection and trim | 165.96 | 155.34 |
| After the helper | 164.66 | 154.62 |
| External Home +58 s PSS / USS | 164.47 / 134.97 | 154.50 / 124.56 |
| On warm return, anonymous / file PSS | 79.43 / 85.03 | 69.94 / 84.58 |
| On warm return, allocator bytes in use / direct | 40.80 / 2.23 | 37.32 / 2.23 |
| After four additional passes on return | 160.83 | 153.04 |
| Quiet native helper median / maximum, ms | 2.280 / 3.098 | 2.384 / 2.767 |

With covers, 137 of 144 scheduled observations were complete. Four missed audio and three had only the generic media flag. In three separate pre-menu checks the first complete observation took another 2.855, 1.449 and 6.166 seconds. Every picture pair changed and every exit restored focus.

**Failed no-cover guest.** The first eight visits had motion and all flags. The ninth had identical nonblack pictures and four incomplete observations. All flags were present again before the menu. Back restored focus in the same instance after an observer reconnection. Stopped with 104/108 complete observations. No final Home sample or diagnostic export. On a new guest all twelve pairs changed, 143/144 observations had all three flags and all Back checks passed. One scheduled sample lacked audio. A separate pre-menu check took an additional 1.886 seconds.

The unillustrated grid started 14.51 MB lower and ended 9.97 MB lower in these two complete guests. Removing all artwork still missed the objective and would impair browsing. The after-clear collection and worker pass together reduced PSS by 1.45 MB and 1.20 MB respectively relative to the ordinary post-clear trim. Their effect is much smaller than the overall difference between these separate streams. Neither guest provides evidence of a decoder object accumulating per visit.

### Isolating the live hint in the ordinary player

Host VPT validation, unpack and independent SHA-256 checks for 211 and 212 passed. For each, compared all 137 source files with `git archive d431b0d`. Checked all 20 unpacked files per package. No local origins, test selectors, memory counters, process map reads, allocator overrides or fixture markers. The same scan matched the test selector and media origin in 210 and the counter method, endpoint and heap reporting in 214. The host VPT warned that it regenerates package metadata during validation.

Private 210 uses the ordinary player on the [fixed stream](simulator.md#minimal-live-player-comparison). Each reference guest disables only the after-live flag. Both paths include normal media retirement and the first trim. No timing or memory probes in the app. The six cards have no images in these first trials. Memory values use main-process decimal MB. Each row represents one blank AArch64 simulator. The first two used 12 visits to the same room with at least eleven seconds in the library. The last two alternated two cards on the [short switching schedule](simulator.md#switching-before-the-library-has-been-idle-for-five-seconds).

| Mode in order | Idle | Back 1 / 6 / 12 | Growth | Home +58 s PSS / USS | Active peak | Repeat start median / max, s |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Quiet with hint | 89.25 | 132.57 / 138.72 / 146.43 | 13.86 | 146.51 / 116.91 | 177.99 | 0.847 / 1.072 |
| Quiet reference | 89.07 | 132.97 / 151.04 / 159.73 | 26.77 | 156.95 / 127.04 | 187.45 | 0.833 / 1.111 |
| Rapid with hint | 86.38 | 156.12 / 172.29 / 178.65 | 22.53 | 160.80 / 133.16 | 191.81 | 0.836 / 1.084 |
| Rapid reference | 88.26 | 158.61 / 195.97 / 204.50 | 45.88 | 184.28 / 155.17 | 204.06 | 0.826 / 1.072 |

All 480 scheduled samples, 48 motion pairs, 48 focus returns and four same-instance relaunches passed. No interrupted responses. Each quiet guest received the same 132 fragments totaling 176,345,580 media bytes. Each rapid guest received 96 fragments totaling 127,578,048 media bytes. All sessions used one initialization response. Flags cleared by 1.986 s.

With quiet returns, the final difference was 10.44 MB. Both starting points were within 0.18 MB. During rapid switching Back-to-OK intervals were 3.340–4.065 seconds, with the last Back-to-Home intervals of 3.005 and 3.224 seconds. Every visit canceled the five-second quiet wait. The two guests already differed by 25.85 MB at the last Back. At Home the gap was 23.48 MB. This comparison cannot assign that difference to the extra hint, which had no opportunity to run before Home.

### Reusing a page and shortening the quiet wait

The following private AArch64 viewer builds use the archived `d431b0d` source and the same [type and package checks](#minimal-live-player-and-allocator-reuse). All passed. The fixed-input archives change only the alignment or live inactivity timer from 210, with identical player and observer behavior. They contain no in-process memory instrumentation.

| Build | Treatment | AArch64 SHA-256 |
| --- | --- | --- |
| 217 | Like 215, skip repeated image clears for the same page during live playback | `56787cd41e42f7a19f6242a12d0f824cbd042004c0bf30fd039b392224656da0` |
| 218 | Fixed input, 512 KiB alignment, 5 s | `e79b2c78eca471f7d5601c807cd3e42ae79cc15ec71696b80186d9211cf78796` |
| 219 | Fixed input, 512 KiB alignment, 2.3 s | `4a286c4bbd0c1577a1c208fba6bb6bf532b245ebc64276a5e2bc75bc5f59ef56` |
| 220 | Fixed input, 1 MiB alignment, 2.3 s | `1b594cdc03a24f18abc2a2f71b423daae2d9512da0f4474b534bd8b4d944ba3f` |

On 217 the viewer remembered which catalog results had already released decoded images using a weak set. This let the returning grid keep the same page warm across subsequent visits. The normal image clear on Home remained. With the same public card and visible tier, median idle PSS was 123.05 MB. Back 1, 6 and 12 left 155.29, 162.61 and 165.65 MB. Active median / P95 / peak was 171.96 / 176.23 / 176.95 MB. Home +58 s PSS / USS was 162.87 / 133.31 MB. Twelve pairs showed motion and every exit restored the same card. On visit six, three scheduled observations had just the generic media flag and one lacked audio. The separate pre-menu check recovered in 3.864 s. Overall 140/144 complete observations. Native helper median / maximum was 2.739 / 4.331 ms.

The 1.60 MB reduction at Home relative to 215 was smaller than the observed variation between guests. Active median PSS rose 0.29 MB. The measurements do not establish whether each mount decoded the images again. Retain the existing image cleanup.

**Rapid repeat.** Reversed the order of the [rapid 210 comparison](#isolating-the-live-hint-in-the-ordinary-player). The reference reached 194.91 MB on the last Back and 169.54 MB PSS / 140.57 MB USS on Home. The candidate reached 192.08 MB on Back and 153.33 MB PSS / 123.79 MB USS on Home. Starting PSS was 88.18 and 89.37 MB. The extra reduction from the last Back to the last Home sample was 13.37 MB on this repeat. The first pair had no such advantage. Across both orders the references ended at 184.28 and 169.54 MB. The two candidates ended at 160.80 and 153.33 MB. All four guests had 96/96 complete observations, the same 127,578,048 media bytes per guest, motion and the correct card after every exit. One late hint did not consistently reach 150 MB.

### Rapid switching with the additional hint

Replayed the same 12 alternating visits on the [private fixed-input archives](#reusing-a-page-and-shortening-the-quiet-wait) in order 220, 219, 218, then 219, 220 after the second 210 pair. Each guest had 96/96 complete checks, twelve moving picture pairs and twelve returns to the intended card. The 480 checks across the five guests used the same media responses, eight fragments per visit and 127,578,048 media bytes per guest. All flags cleared within 1.991 s. The usual 2.55 s library reading can precede the quiet task because waiting starts after navigation and input can postpone it. Peak playback and Home +58 s are more useful than the last Back reading for this comparison.

| Build, configuration | Idle PSS | Active peak | Last Back | Home +58 s PSS / USS | Repeat start median / max, s |
| --- | ---: | ---: | ---: | ---: | ---: |
| 220, 1 MiB, 2.3 s | 88.85 | 177.42 | 170.72 | 145.22 / 115.65 | 0.818 / 0.855 |
| 219, 512 KiB, 2.3 s | 88.91 | 183.70 | 184.16 | 155.93 / 126.53 | 0.818 / 0.858 |
| 218, 512 KiB, 5 s | 85.60 | 187.95 | 187.93 | 165.27 / 138.67 | 0.811 / 0.851 |
| 219 repeat | 88.24 | 180.54 | 180.28 | 147.93 / 118.87 | 0.814 / 0.857 |
| 220 repeat | 84.04 | 170.05 | 163.95 | 131.61 / 105.81 | 0.822 / 1.055 |

Averaging the two guests for each configuration from unrounded KiB gives the following decimal MB. The reference and 5 s rows use both orders on 210. Read these as small samples.

| Rapid, 12 visits | Idle | Active peak | Home +58 s | Home minus idle |
| --- | ---: | ---: | ---: | ---: |
| Ordinary trim, 5 s | 88.22 | 206.04 | 176.91 | 88.69 |
| Live hint, 1 MiB, 5 s | 87.88 | 195.04 | 157.07 | 69.19 |
| Live hint, 512 KiB, 2.3 s | 88.58 | 182.12 | 151.93 | 63.35 |
| Live hint, 1 MiB, 2.3 s | 86.44 | 173.73 | 138.41 | 51.97 |

Both 220 guests ended below target. The mean difference from the 5 s live hint was 18.66 MB at Home and 17.22 MB after allowing for starting memory. The lower 220 result began 4.81 MB below the other 220 guest. Retest remote input during cleanup, real playback, longer switching and the current art path before relying on this timer.

### File mappings after public playback

Private 221 added read-only process mapping totals to 215. No path, address or file contents in the exported counters. Grouped names locally by broad purpose with a catch-all bucket. A matching name cannot establish which caller allocated memory. Used a fresh guest, the same public HLS tier, a normal illustrated catalog and twelve visits. VPT, AArch64, 16 entries, application types and digest passed.

| Build | Extra measurements | AArch64 SHA-256 |
| --- | --- | --- |
| 221 | File and anonymous process mapping categories | `e63a3ebc640c3ef3070342a3a93be770b29b5e1276c310650b5fc9a173064559` |

| Decimal MB | Before first play | Back 1 | Back 6 | Back 12 | On warm return |
| --- | ---: | ---: | ---: | ---: | ---: |
| Internal PSS | 119.95 | 151.32 | 162.86 | 160.21 | 156.28 |
| Anonymous PSS | 61.51 | 68.82 | 80.36 | 77.23 | 73.35 |
| File PSS | 58.44 | 82.50 | 82.50 | 82.97 | 82.93 |
| Media-related mappings including private data | 1.38 | 22.58 | 22.58 | 22.58 | 22.58 |
| Runtime mappings | 19.79 | 20.03 | 20.03 | 20.03 | 20.03 |
| Font mappings | 7.90 | 8.01 | 8.01 | 8.01 | 8.01 |
| Packaged assets and libraries | 4.14 | 5.85 | 5.85 | 5.85 | 5.85 |

The media group accounted for a **one-time 21.20 MB** change. On warm return, 20.49 MB of its PSS belonged to non-writable file mappings with zero dirty and anonymous counts, including 12.13 MB of private clean executable pages and 3.57 MB of private clean read-only data. That suggests a potentially recoverable cost after playback has stopped. It does not explain continuing growth on each entry. The largest difference between category sums and the corresponding rollup was 0.12 MB.

Externally, idle was 119.94 MB, active median / peak 171.92 / 177.69 MB and Home +58 s 156.24 MB PSS / 128.50 MB USS. Two of 144 scheduled checks had only the generic media flag. All twelve menu checks had the three flags, all picture pairs changed and the card was restored on every exit and on return.

### Viewer live deadline and remote input

Compared 220 and 210 with the live hint enabled using the [timed direction test](simulator.md#direction-keys-near-the-viewer-live-timer). Alternated Right and Left around 2.3 s after Back and reversed the order of the eight offsets. In both guests all sixteen single key presses reached the expected card and held focus at the second check. Neither needed an extra key, a late retry or an image fallback. Each received 128 complete media fragments and passed 128/128 scheduled playback samples with 16 moving picture pairs. These are end-to-end times to observe the target through the simulator and automation bridge.

| Viewer | Quiet wait | Median / slowest key observation, s | Repeat start median / slowest, s | Active median / peak PSS, MB |
| --- | ---: | ---: | ---: | ---: |
| 220 | 2.3 s | 0.392 / 0.656 | 0.818 / 1.092 | 187.50 / 213.14 |
| 210 | 5 s | 0.384 / 0.668 | 0.842 / 1.080 | 185.13 / 198.74 |

Here 220 had a 14.40 MB higher active peak. A direction before the deadline postpones cleanup and entering the next player cancels it. This schedule does not guarantee a cleanup on every Back. These trials only measure input and playback. The [repeatable timing comparison](#rapid-switching-with-the-additional-hint) measures the final background state.

In `d3c259596e2235a349a9c58ca7aed565481b2f08` the viewer uses 2.3 seconds for retired live players. The original 5 seconds remains for all other cases. The revised deadline test and the new input-during-release test failed on the earlier code. The subsequent video test already passed. With the change, `npm run test:viewer` passed 9/9 and `sh docker/check.sh` passed formatting, both application type checks with 44 known vendor diagnostics, the Linux release checks and 19 + 126 + 39 + 9 Node tests. No skips. Kept the 1 MiB alignment, input cancellation and release barrier.

### Asking the kernel to reclaim cold media pages

The two private experiments below use the 221 diagnostic setup in separate copies of `d431b0d`. The intervention runs only after the Home observation of the detached library and its extra allocator checks. Added file totals immediately before and after the request. Checked the loader metadata for the app's own process through [dl_iterate_phdr](https://man7.org/linux/man-pages/man3/dl_iterate_phdr.3.html). See the [Linux memory advice semantics](https://man7.org/linux/man-pages/man2/madvise.2.html) and [mapping statistics](https://docs.kernel.org/filesystems/proc.html). Application types, AArch64 VPT validation, 16 entries and SHA-256 passed using the commands above.

| Build | Private experiment | AArch64 SHA-256 |
| --- | --- | --- |
| 222 | Non-binding page-out advice for non-writable file-backed media loads | `90acfe86e27b1fb946ca3a8e816671cd03e2ae3a0d0fc30dcedeb81a2328ae89` |
| 223 | Release only the process's verified clean file pages for selected playback libraries | `d67220cfde5a9ad99d29517db918ca017db4bed6e773b816180ec4c4841009f7` |

On 222 the app enumerated 66 media-related objects on read-only filesystems. It sent `MADV_PAGEOUT` for 79 page-aligned ranges totaling 37,084 KiB. All calls returned success in a total of 2.511 ms including the checks. Process PSS stayed at 164.77 MB, file PSS at 86.16 MB and the media category at 22.75 MB. The external Home +58 s result was 164.67 MB PSS and 134.55 MB USS. A successful request did not demonstrate any recovery. Linux [may filter file page-out](https://github.com/torvalds/linux/blob/v6.6/mm/madvise.c) according to the mapping and file permissions. These counters cannot establish why the simulator kept the pages.

All twelve pairs changed and the card always regained focus. Of 144 scheduled checks, 138 were complete, two lacked audio and four had the generic media flag only. The separate pre-menu check on visit ten recovered on the fourth additional reading at 1.875 s.

**Clean private file pages.** The second test used a different operation. `MADV_DONTNEED` removes the calling process's current translations and can discard private changes. A subsequent access to unchanged file-backed data can load it again. Do not apply this to heap pages, anonymous memory, writable loads or ranges with private changes. Do not infer free physical RAM from process PSS. The OS may retain shared file-cache pages.

In the private 223 archive, considered only selected GStreamer and codec libraries. Matched the program loader's file-backed, non-writable load segments to clean private mappings in this process with the same file device, inode, offset, permissions and full-page coverage. Required a regular file on a read-only mount, no zero-fill extension, and zero anonymous, shared dirty, private dirty, swapped and locked counts. Skipped leading and trailing partial pages. Never changed permissions, unmapped a library or wrote to mapped storage. Compared a second list covering additional media, video and audio libraries on 224. Excluded protected media and cryptographic libraries. Both guests returned to the selected card and then played it twice for another 24 observations per visit.

| Build | Private experiment | AArch64 SHA-256 |
| --- | --- | --- |
| 224 | Same tests as 223 with the additional media components | `4da28c7462bedb2472987b7ac72daa0db277aecbc79a67384336773ab90ae8fd` |

224 also passed the [AArch64 checks](#minimal-live-player-and-allocator-reuse). The internal before and after observations bracket only the file operation, after the [215 library experiment](#effect-of-the-library-on-the-public-viewer). Each guest had 12 HLS plays at the same visible tier in the same public room before Home. PSS and USS are decimal MB.

| Observation | 223 | 224 |
| --- | ---: | ---: |
| Idle PSS | 122.51 | 122.46 |
| Back 1 / 6 / 12 | 153.64 / 163.12 / 163.61 | 155.89 / 161.54 / 162.46 |
| Active median / peak | 172.60 / 180.60 | 171.83 / 178.06 |
| Active state checks | 131/144 | 140/144 |
| Internal PSS before / after | 162.44 / 156.19 | 158.99 / 140.45 |
| File PSS before / after | 84.73 / 78.48 | 84.60 / 66.07 |
| Anonymous PSS before / after | 77.71 / 77.71 | 74.38 / 74.38 |
| Media category before / after | 22.69 / 16.45 | 22.74 / 4.20 |
| Files / requests / errors | 36 / 39 / 0 | 65 / 78 / 0 |
| Check and release time, ms | 4.727 | 7.437 |
| External Home +58 s PSS / USS | 156.13 / 128.75 | 140.42 / 114.12 |
| First two starts after return, s | 2.552 / 2.056 | 2.054 / 2.564 |
| Subsequent checks | 48/48 | 48/48 |

The file operations lowered PSS by 6.26 MB and 18.54 MB using the original KiB. Both retained their lower media-category values at the next active callback. On 223, four original samples missed audio and nine had only the generic media flag. On 224, four had just the generic flag. One separate pre-menu recovery took 5.723 s on 223 and one 1.858 s on 224. Those interruptions preceded the first file operation. All 28 pairs had motion and all 28 Back actions restored the original card. The result below 150 MB on 224 warrants a check with a normal viewer build, repeated returns and no in-app PSS probes.

### Live file requests in an ordinary viewer archive

Rebuilt the [viewer-only timing change](#viewer-live-deadline-and-remote-input) as 225. Added the [hidden viewer file request](../Architecture.md#idle-media-files) in `64da3fc6a6fca7a9ad7285cc23df29597364de6c`. Build 226 uses the ordinary grid, cover resolution, live HLS and 1 MiB alignment. It omits in-app PSS probes, post-return experiments and the second JavaScript collection from 224. A new play replaces the pending state. The [test procedure](simulator.md#returning-after-live-file-release) measures the second and third launches of the player in the same process after leaving the grid for Home.

| Build | Unmodified viewer archive | AArch64 SHA-256 |
| --- | --- | --- |
| 225 | `d3c2595` before file release | `11c90d399de8e00d3b3b229b101efc9739bba382a438b7c4be3c624efc4a7688` |
| 226 | `64da3fc` with file release | `5ae85c1d31f84b34c8a37735ab119039facf9050a9a7aca09c38b9614790b89a` |

Four of the updated viewer tests failed on the earlier archive. With the new code, `npm run test:viewer` passed 12/12. Regenerated the memory binding and checked formatting. `sh docker/check.sh` passed both strict type checks with 44 pinned vendor diagnostics, Prettier, 19 + 126 + 39 + 12 tests without skips, and both Linux checks. The native file tests use simulated loader entries and mapping text, with page advice intercepted. They cover private read-only and executable flags, exact file and offset matching, boundary rounding, zero-fill and overflow, protected names, missing and malformed data, mount checks and kernel refusal. These tests establish behavior on those inputs only.

Both builds passed the [AArch64 build checks](#minimal-live-player-and-allocator-reuse). Compared all 137 and 139 source files respectively with the Git archives. Unpacked each package, checked all 20 files for experiment markers and inspected native imports with the SDK's `llvm-readelf --dyn-syms --wide`. The first audit incorrectly treated `dl_iterate_phdr` as a unique identifier for the feature. It was present on 225 too. The distinctive imports on 226 were `madvise` and `statvfs`. Only its viewer library contained the mapping path. The diagnostic 224 positive control matched five probe markers.

Used the same visible CS2 live card and tier as [the published viewer comparison](#public-cs2-on-the-first-viewer-candidate). PSS and USS are decimal MB. Back refers to the foreground library after ten seconds. Home refers to 58 seconds in the background.

| Viewer | Idle | Back 1 / 6 / 12 | Growth | Home PSS / USS | Active median / peak | Complete samples | Repeat start median / max, s | Next two starts after Home, s |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 225 | 122.84 | 155.33 / 163.50 / 166.89 | 11.56 | 166.97 / 137.39 | 174.03 / 182.94 | 136/144 | 2.057 / 2.308 | 2.549 / 2.046 |
| 226 first guest | 123.33 | 155.72 / 165.15 / 167.26 | 11.54 | 166.60 / 136.20 | 175.35 / 178.85 | 144/144 | 2.064 / 2.555 | 2.558 / 2.079 |
| 226 second guest | 119.26 | 148.21 / 158.84 / 158.77 | 10.56 | 142.16 / 119.23 | 170.69 / 179.21 | 144/144 | 2.055 / 2.068 | Incomplete |

All 36 picture pairs changed. All 36 exits reached zero flags by 1.986 s and restored the card. All three original processes came back with focus on the same card. On 225, four scheduled samples lacked audio and four had only the generic media flag. Three separate pre-menu checks recovered after 1.899, 1.888 and 1.867 s. The two additional plays passed 48/48 samples on 225 and on the first 226. On the second 226 the post-return player reached two consecutive complete media states, then the first menu inspection after the next 24 s failed to confirm both HLS and the quality control. The observer stopped before writing those 24 samples. This is an unresolved return check. Later trials keep the observations on failure and retry reading the menu without sending another key.

Across the two 226 guests, the mean final PSS was 154.38 MB. One of the two reached the target. The difference from the last Back was 0.66 and 16.61 MB. The earlier 224 result was insufficient to predict either one. Check whether Home enters the file helper and which checks it passes, including the time limit. Preserve every exclusion on private, altered or unidentified memory.

### Why one Home left file pages resident

Instrumented only the file request in two private copies of `64da3fc`. These record counts and elapsed time, with a flag for each callback. The simulator exports the counters to loopback only after the application comes back. No library name, address, identifier or content leaves the process. Used the [usual simulator checks](#minimal-live-player-and-allocator-reuse). Each of these builds passed strict application types with the same 44 known dependency messages, 16 entries, AArch64 validation and digest verification.

| Build | Private archive | AArch64 SHA-256 |
| --- | --- | --- |
| 229 | Eligibility counters and fixed input with covers | `2dc4e47baa27a05476bda2b3092411ad7e7deee399896c1337bef09b95beba86` |
| 230 | Eligibility counters on the public path | `c89d81a45245ccb2c120bb2f4766551cd02b6f6e87e0df61aadbd8c59982ff0f` |

**Home after every visit.** Played for twelve scheduled observations, pressed Back and waited eleven seconds. Pressed Home, reopened the same catalog on the same instance and repeated six times. The first five background values are at ten seconds, the last at 58 seconds. There was no quality-menu step. Each request found 65 libraries and 97 clean ranges. All 78 requests for 37,080 KiB of virtual file ranges were accepted each time. The amount requested is not the amount saved. Viewer 229 received 11 fragments and 14,695,465 media bytes on every visit.

| Viewer | Idle PSS, MB | Background PSS in order, MB | Media checks | Repeat start median / max, s | File check median / max, ms |
| --- | ---: | --- | ---: | ---: | ---: |
| 229 fixed | 88.04 | 112.92, 120.16, 117.03, 120.07, 122.32, 118.82 | 72/72 | 0.857 / 1.103 | 12.081 / 19.479 |
| 230 CS2 | 116.98 | 127.47, 131.46, 131.36, 133.59, 135.87, 137.15 | 72/72 | 2.079 / 2.557 | 10.123 / 13.784 |

Both guests had motion on each pair. Every Back and Home return reached the right card. These runs do not cover twelve consecutive exits to the foreground library.

**Home only after twelve exits.** Repeated the public CS2 procedure including the menu on a fresh guest with 230. Idle PSS was 124.22 MB. Back 1 / 6 / 12 measured 155.99 / 164.87 / 167.99 MB. Home +58 s left **166.43 MB PSS and 136.09 MB USS**. The hidden effect, grid completion and file method all ran. After 21,504 lines, the clock read **32.036 ms** against a 25 ms limit. The incomplete read had 82 clean candidates. No advice was sent. There was no overflow or kernel refusal. This demonstrates one cause of a small drop in a traced guest. The uninstrumented first 226 has no corresponding timing evidence.

On 230, 143 of 144 main readings had all three flags. One missed audio. Both replays showed the menu on the first check. The first replay had 24/24 complete states and the second had 13/24. Ten had only the generic media flag and one lacked audio. All fourteen picture pairs changed and all focus checks passed. These incomplete states occurred even though the file helper had issued no advice. Keep them in the comparison. Test a larger background time allowance with unchanged file protections, then confirm on ordinary packages.

### Allowing a slow file check after Home

In `c1da7e7168b976da3dc015b6183fd51e8b2c42ec`, skip headers without a shared library suffix before parsing the numeric fields. Allow a 75 ms background window. This accommodates the [observed partial read](#why-one-home-left-file-pages-resident) with margin for the remaining records. All file protections, the bound of 128 retained ranges and the 64 MiB advice ceiling remain in place. No new foreground work. Calls can still run past the last time check, and the operation remains optional.

In the Linux wrapper test, an artificial 33 ms read missed the old deadline and failed the new positive case. The revised helper accepted the synthetic eligible pages after that delay and refused them with a 100 ms delay. Verified with `docker compose run --rm -T check sh -c 'ulimit -c 0; sh tools/check-live-memory.sh'`, then `sh docker/check.sh`. Both Linux checks, 196 Node tests with zero skips, formatting and both strict type checks passed. The type allowlist still contains 44 vendor diagnostics.

| Build | Private diagnostic archive based on `64da3fc` with the revised deadline | AArch64 SHA-256 |
| --- | --- | --- |
| 233 | Same public eligibility counters as 230 | `958fc972b2e68deaeb3223a15268e6dc03c606ec50c968959b681af49ec94974` |
| 231 | Same public counters and a separate allocator comparison at Home | `bfcfafe340c85c5126fd17308ffb4e274ae89a0a399a85a35f8d0cb2386f21f0` |
| 232 | Same counters in a selectable fixed-input comparison | `153abec59025c73847487473bda0e73ae32c16ce418900b12e5ae4e0c8a873da` |

All three passed [AArch64 build validation](#minimal-live-player-and-allocator-reuse) and strict application types. The [earlier return experiment](#smaller-alignments-on-the-public-path) suggested that 512 KiB alignment and eight blocks could release additional anonymous pages. Build 231 uses that combination only on the final Home trim, retaining the same maximum of 16 workers. Build 232 allows comparing it with four blocks at 1 MiB during that same trim. Both leave the foreground cleanup unchanged. On 231 and 232 only, snapshots immediately before and after the worker call include anonymous PSS, allocator space and RSS high water.

| Public CS2 | 233 | 231 |
| --- | ---: | ---: |
| Idle PSS, MB | 119.62 | 123.36 |
| Back 1 / 6 / 12, MB | 150.19 / 158.70 / 157.51 | 157.44 / 164.16 / 167.49 |
| Active median / peak, MB | 171.33 / 174.14 | 176.60 / 186.73 |
| All three flags | 138/144 | 131/144 |
| Repeat start median / max, s | 2.561 / 2.573 | 2.312 / 3.058 |
| File check time, ms | 35.077 | 19.354 |
| Home +58 s PSS / USS, MB | 140.37 / 117.57 | 140.83 / 114.57 |
| First two starts after Home, s | 3.328 / 2.550 | 3.060 / 2.339 |
| Subsequent checks | 48/48 | 48/48 |

On 233 the new deadline let a check beyond 25 ms finish. It processed 41,160 lines. Both viewers sent 78 file requests with no reported errors. Each guest had 14/14 moving picture pairs, Back to the original card and the expected HLS tier. On 233, five original checks missed audio and one had only the generic media flag. The two separate pre-menu recoveries took 1.407 and 0.458 s. On 231, seven missed audio and six had only the generic flag. Its two recoveries took 0.453 and 0.469 s. A tier match cannot establish equal transfer volume.

On 231 the final allocator call took 15.427 ms. Anonymous PSS fell from 82.68 to 74.73 MB, while file PSS changed by −0.03 MB. Allocator bytes in use and direct allocation size stayed at 42.51 and 2.23 MB. RSS high water stayed at 269.95 MB, but the allocator's arena space grew by 31.28 MB. Check the number of extra pages reclaimed under identical media and what happens over repeated Home cycles before changing the ordinary viewer.

### Comparing the Home trim with covers

On private 232, checked a six-cover grid and twelve live visits with identical source media and the same visible grid in two new guests. Sampled guest-wide `MemAvailable`, `AnonPages`, `Shmem`, `Cached`, `MemFree` and the kernel full-pressure counter immediately after each idle check, the last Back check of each visit, and Home +10, +30 and +58 s. These totals overlap and include unrelated simulator activity. The background worker hint precedes the file operation. All memory values are decimal MB.

| 232 at Home | 4 blocks aligned to 1 MiB | 8 blocks aligned to 512 KiB |
| --- | ---: | ---: |
| Initial covers / media fragments | 6 / 131 | 6 / 132 |
| Total media bytes | 174,997,485 | 176,345,580 |
| Idle / final Back PSS | 94.43 / 157.27 | 92.61 / 144.78 |
| Worker elapsed time, ms | 5.550 | 13.255 |
| Anonymous PSS before / after worker | 77.39 / 70.40 | 68.21 / 68.21 |
| File request time, ms | 10.942 | 17.085 |
| Home +58 s PSS / USS | 131.71 / 105.55 | 127.83 / 103.19 |
| Change in PSS from Back to Home | −25.56 | −16.95 |
| Change in guest available memory from Back to Home | +1.03 | −9.18 |
| Change in guest anonymous memory from Back to Home | −4.83 | +1.69 |

All 288 scheduled playback observations passed. The 24 picture pairs changed and all 24 exits restored the selected card. Both guests had zero growth in the full-pressure counter. Neither had interrupted media responses. On visit eleven, the first guest received segments 5–14 instead of 5–15. This guest fails the exact-transfer check. Keep both observations, exclude the cross-guest comparison from causal claims and defer reverse-order trials. The smaller alignment saved 7.95 MB in the earlier public trial but no anonymous pages here. It also took longer in this pair. **Retain four 64-byte blocks with 1 MiB alignment**. The 512 KiB Home experiment remains private.

## Viewer live memory checkpoint

Completed on `perf/minimal-player-memory` before the [release checks](#release-102-builds-234-and-235). The application revision is `c1da7e7168b976da3dc015b6183fd51e8b2c42ec`. The three viewer changes address [allocator reuse](#viewer-cleanup-candidate), [the quiet wait after live playback](#viewer-live-deadline-and-remote-input) and [file residency at Home](#allowing-a-slow-file-check-after-home). The last change includes the timing correction shown above. The earlier 178 and 179 downloads remain available.

For an expedited handoff, the 232 parameter sweep ended after its first two guests. Use the uninstrumented viewer for the final check. Hardware installation is deferred. The full profile passed the offline suite. The later release checks cover the full simulator package and ARMv7 validation. Direct Home during active playback, a 36-switch repeat and long-session device checks on this revision remain deferred. The earlier [viewer and full package validation](#local-packages-178-and-179) only covers those earlier archives.

| Build | Local viewer archive | AArch64 SHA-256 |
| --- | --- | --- |
| 234 | `c1da7e7`, 2,038,151 bytes, no diagnostic changes | `be18f7ea6dbde293d5de6775b26225703f403c79abbd12a656248b9d65b74215` |

Built with the [viewer command](#minimal-live-player-and-allocator-reuse) and `BUILD_NUMBER=234`. Verified the fixed archive against all 139 source files. Application types passed with the same 44 pinned vendor diagnostics. The SDK verified manifest, third-party and ABI compatibility, 16 entries and the digest. After unpacking, the 20 files passed the [ordinary-package audit](#live-file-requests-in-an-ordinary-viewer-archive) and the copy in ignored `dist/` passed its adjacent SHA-256 file. This AArch64 package was kept for publication with the same digest.

**Same public CS2 card and displayed HLS tier.** Compared separate ordinary viewer runs. Each visit included 12 scheduled one-second checks, a motion pair, the quality menu and Back to the original card. Home was pressed from the library after visit twelve. Values are main-process PSS in decimal MB unless stated otherwise. Differences use the original KiB before rounding.

| Viewer | Idle | Last Back | Growth from Back 1 | Home +58 s | USS at Home | Full media checks | Repeat start median, s |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Published 178, two-guest average | 122.85 | 177.44 | 19.94 | 177.56 | 147.78 | 286/288 | 1.813 |
| Local 234, one guest | 122.42 | 165.77 | 10.04 | **145.22** | 119.33 | 138/144 | 2.310 |

The final background result was 32.34 MB lower (18.21%) and 4.78 MB below the target. This is one passing result. The app still grew in the foreground. From the final Back to Home it dropped 20.54 MB. PSS was 145.24 MB at 1.9 seconds and 145.22 MB at 10, 30 and 58 seconds. No process restart, swap PSS or reported DRM memory. A PSS reduction cannot establish an equal drop in physical memory use. See [the guest observations](#comparing-the-home-trim-with-covers).

On 234 the first start took 3.573 s and the longest repeat took 2.571 s. Median active PSS was 173.27 MB and the peak was 178.90 MB. All twelve pairs changed. All twelve exits cleared the media flags by 1.974 s and restored the original card. Five scheduled checks missed audio and one had only the generic media flag. All twelve separate pre-menu checks were complete. The same instance reopened to its card in 0.387 s. The public stream varied across guests. The slower repeat start median and incomplete readings warrant follow-up. Neither actual sound nor frame pacing was verified.

Two additional plays of the selected live room in the original instance started in 2.562 and 2.302 s. Both had motion and the same HLS tier, and both Back actions restored focus. The first had 23/24 scheduled checks with all flags, with audio absent from one reading. The second had 24/24. This is a return from a backgrounded library followed by OK. It does not test automatic resumption from a backgrounded player.

The independent FFmpeg and MP4Box checks passed 3/3 with `node --require ./tools/register.cjs --test tools/mp4-seeks.test.cjs`. These are offline progressive playback checks for the full profile.

**Local handoff.** The ignored `dist/minimal-study/` directory contains 112 anonymous numeric observation files plus offline readers and instructions. Verified all 140 entries in `SHA256SUMS` and replayed the commands in its README with Python assertions enabled. SHA-256 of the list is `3f4bfa3ba737c3442614c40acf14e4f179e5d4aeac79587aefb491a6211ce3bd`. The simulator was stopped and disconnected, and local test listeners were closed. From this checkout use

```sh
cd dist/minimal-study
shasum -a 256 -c SHA256SUMS
python3 -B public_series_report.py cs178a,cs178b csRelease234
python3 -B return_report.py csRelease234
python3 -B hidden_report.py csTrace230 csWait233 csHalf231
```

**Next step.** Repeat the [ordinary public check](simulator.md#returning-after-live-file-release) in new guests and both orders, including direct Home during playback. Compare identical media transfers in a separate longer switching test. Recheck the incomplete flags, startup times and slow background reads under pressure. The current result cannot establish a consistent upper bound or identify a leaking decoder. Keep the viewer-only guards, existing media quality, cover resolution, and TypeScript and C++ boundary. There was no physical installation. The [release record](#release-102-builds-234-and-235) follows.

## Release 1.0.2 builds 234 and 235

Prepared [Viewer 234 and Full 235](https://github.com/yichuan-huang/bilibili-vega/releases/tag/v1.0.2-builds-234-235) on 2027-01-01 UTC. All four packages use application revision `c1da7e7168b976da3dc015b6183fd51e8b2c42ec`. The release commit changes documentation and the matching default build numbers. No other application or dependency changes followed the [Viewer 234 simulator run](#viewer-live-memory-checkpoint).

On Apple Silicon macOS, built from separate clean Git archives using Docker Compose, Vega SDK 2.0.15159 and Amazon Shaka 4.16.13-r1.2. Reused the exact tested Viewer 234 AArch64 package. For each remaining combination used the following command, substituting `viewer` and 234 or `full` and 235, with `armv7` for the TV or `aarch64` for the simulator.

```sh
docker compose run --build --rm -T -e VEGA_PROFILE="$profile" -e VEGA_TARGET="$target" -e BUILD_NUMBER="$number" build sh docker/build.sh
```

The local `sh docker/check.sh` run passed both strict type checks with 44 pinned vendor diagnostics, formatting, both Linux native suites and 19 + 126 + 39 + 12 Node tests with zero skips. The installation guide test covers the four filenames, four matching checksum links and profile defaults in both languages. The earlier three FFmpeg and MP4Box tests apply to the same application revision.

For all four builds the source check matched 139 tracked files against the application revision. The package checks covered 16 archive entries, third-party validation with the Vega packaging tool, the manifest, the target ELF architecture and a scan of 20 unpacked files per package for test instrumentation. Only Viewer imported `madvise` and `statvfs`. The SDK reported that it would regenerate `meta-info/` during validation.

| Release package | Bytes | SHA-256 |
| --- | ---: | --- |
| `bilibili-vega-1.0.2-235-aarch64.vpkg` | 2,349,638 | `b386a3996cba2ba0fe3d6ab04134385565712d7d55b8a1caeada76c619761750` |
| `bilibili-vega-1.0.2-235-armv7.vpkg` | 2,314,699 | `aa19a6cd5ad55e61715483ec166aae5cf275914f39850f8fe2b0d03f79dde116` |
| `bilibili-vega-viewer-1.0.2-234-aarch64.vpkg` | 2,038,151 | `be18f7ea6dbde293d5de6775b26225703f403c79abbd12a656248b9d65b74215` |
| `bilibili-vega-viewer-1.0.2-234-armv7.vpkg` | 2,002,307 | `8fd49806a62484ba7f4dc7cd9f074cf5f059e506fc441f0237949dad6bc36ef1` |

All eight draft attachments matched their expected names, sizes and GitHub SHA-256 digests. Downloaded the four packages and four checksum files from the draft, compared every byte with the local files and verified each package with `shasum -a 256 -c`. The release tag identifies the source for the [GitHub Actions checks](https://github.com/yichuan-huang/bilibili-vega/actions/workflows/checks.yml).

Playback evidence for this release covers only Viewer 234 on the AArch64 simulator. Full 235 passed the offline and package checks. Neither ARMv7 package was installed. The next measurement is the repeat run described in the [Viewer checkpoint](#viewer-live-memory-checkpoint).
