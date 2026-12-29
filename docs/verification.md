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
