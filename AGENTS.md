# BiliTV for Vega OS

Start with [verification](docs/verification.md), [architecture](Architecture.md), [privacy](PRIVACY.md) and the [README](README.md). Check the current checkout before continuing. The reference application is [BiliTV 0.8.7](https://github.com/iori10500/bilitv-vega-tv/tree/425a121da69a6955fbab64af98539f4f77e86770). Retain the MIT license, upstream notices and attribution.

## Workflow

- Inspect `git status --short --branch`, tracking and remotes with credentials redacted. Fetch the user remote separately from the read-only upstream. Only fast-forward a clean tracking branch. Preserve local edits and commits. Never reset, stash or force-push user work.
- Keep baseline, migration, behavior changes and performance work in independently reviewable commits. Review all files and history before an authorized push to the public `yichuan-huang/bilibili-vega` repository. Check the remote tip and follow CI for the exact commit.
- Use Google style and the local formatter on touched code. Write English comments, diagnostics and engineering notes. Maintain the English README and its Chinese counterpart. Use English keys and the shared catalogs for new strings. Escape Simplified Chinese JSON with Unicode sequences.
- Keep account data, QR payloads, device IDs, signed URLs, raw logs, SDKs, generated player files and packages local. Use synthetic accounts and media events. Never exercise real social writes in tests. Verify the target and existing installations before sideloading. Obtain separate permission for replacement.

## Verification

- Run `sh docker/check.sh` locally and in CI. For quick feedback use `npm test` and `npm run test:client`. Run the release build from a fixed checkout with `docker compose run --build --rm -T build sh docker/build.sh`. Add `-e VEGA_TARGET=aarch64` before `build` for the Apple Silicon simulator.
- Build the optional viewer profile with `-e VEGA_PROFILE=viewer` before the Compose service name. Keep the default full build working. Run `npm run test:viewer` for focused checks. Stage the profile only in a disposable copy. Read the [viewer and quality notes](docs/verification.md#viewer-profile-and-web-quality) and the [live switching handoff](docs/verification.md#handoff-after-live-switching-tests) before comparing packages.
- Update the verification log with the revision, environment, commands, results, skips, artifact digests and next step. Keep simulator, device and offline results distinct.
- For live memory work, start at the [viewer checkpoint](docs/verification.md#viewer-live-memory-checkpoint). Keep foreground Back separate from Home +58 s. Compare fixed-input transfers before attributing a change to cleanup. Preserve the [idle file safeguards](Architecture.md#idle-media-files) and keep instrumentation out of ordinary packages.
- The first release uses strict TypeScript, React Native for Vega 0.83 and C++ TurboModules. Rust decision pending device evidence. Only consider an isolated hotspot after measuring the first release on a third-generation Fire TV Stick 4K. Require repeatable gains beyond natural variation with equivalent behavior and no material regression. See the verification log.
