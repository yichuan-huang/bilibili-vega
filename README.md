# BiliTV Vega

[简体中文](README.zh-CN.md) · [Architecture](Architecture.md) · [Privacy](PRIVACY.md) · [Verification](docs/verification.md) · [Simulator tests](docs/simulator.md)

A community Bilibili client for the third-generation Fire TV Stick 4K with Vega OS 2.x. It uses React Native for Vega, W3C Media, Amazon's Shaka integration and a C++ casting module. Its package ID is `com.yichuanhuang.bilibilivega`, separate from the upstream app. The interface starts in Simplified Chinese. English, Spanish and the TV locale are available in Settings.

## [Download 1.0.2 · build 154](https://github.com/yichuan-huang/bilibili-vega/releases/tag/v1.0.2)

Choose **ARMv7** for a third-generation Fire TV Stick 4K or **AArch64** for the Apple Silicon Vega simulator. Download the matching `.sha256` file and [verify it before installation](#sideload). Both packages passed build and integrity checks. Physical TV playback, memory, frame rate and audio sync remain untested.

This release loads covers as you browse, clears decoded images when you leave and requests smaller seek previews where supported. Preview tiles can look softer. If loading fails, the app retries the original image. The video quality stays the same. When you return to live playback, the player can try a [recently working backup line](docs/verification.md#return-with-a-stale-backup) for up to two minutes using a fresh playback address.

## Viewer edition and quality selection

The [local development builds](docs/verification.md#viewer-profile-and-web-quality) include a **viewer** edition for live streams and videos. It omits danmaku, live chat and casting. Subtitles, chapters, line switching and playback recovery remain available. The full edition is still the default build. Both editions use the same app ID and cannot be installed side by side. The public 1.0.2 download above predates these changes.

Press **Up → Quality** to see the current video's or room's tiers. The names come from Bilibili's web playback response. A video tier with no usable track appears as unavailable. Live choices come from the room's compatible HLS streams. Account entitlements, region, source and codec support can change what plays. A saved preference from another title cannot add an extra choice.

In one guest CS2 room, choosing Original or Blu-ray still returned the same tier as Auto. The viewer keeps that stream playing while it checks the request. It only replaces a healthy decoder when the delivered tier changes. If a live tier requires AV1 and Vega cannot confirm acceleration, the app prefers another compatible stream when available. The menu still shows the actual quality.

## Background memory and next steps

**The viewer can still exceed [Amazon's 150 MB background budget](https://developer.amazon.com/docs/vega/2.0/faq).** Vega may stop the app while you are away. These AArch64 simulator readings are main-process PSS in decimal MB, 58 seconds after Home.

| Scenario | Earlier viewer | Updated viewer |
| --- | ---: | ---: |
| [Six choices returning the same live tier](docs/verification.md#controlled-tier-changes-and-repeated-returns), two-run means on identical local media | 161.42 MB | **141.55 MB** |
| [30 minutes of public CS2](docs/verification.md#public-playback-on-viewer-166), different rooms | 162.66 MB | 161.29 MB |
| [Same guest video](docs/verification.md#public-playback-on-viewer-166) after those broadcasts | 170.21 MB | 167.42 MB |

The controlled test cut decoder starts from seven to one per run. In a [separate removal test](docs/verification.md#private-removal-controls), omitting danmaku and chat saved about 8 MB at Home. Most of that difference was already present before playback. Removing casting shrank the package without a consistent additional memory saving. Public results vary by stream and session. The latest half-hour had 15 incomplete media readings out of 1,800 and resumed automatically in 2.04 s. No physical device was tested.

[Repeated entry](docs/verification.md#same-nominal-viewing-time-with-and-without-home) remains the larger problem. After about four minutes of local video, continuous playback left 138.79 MB in the background. Twelve visits left 164.90 MB and requested 44 more media segments. The next test will separate the cost of refilling the buffer from the cost of restarting the player.

<details>
<summary>Published 1.0.2 memory comparison</summary>

Build 154 uses the application code tested in build 148. The [release checks](docs/verification.md#release-102-build-154) distinguish package verification from playback tests.

| Simulator test | Earlier local build | Build 148 |
| --- | ---: | ---: |
| [30 minutes of 1080p60 HLS](docs/verification.md#build-148-sustained-hls), 58 s after Home | 172.85 MB (117) | **161.79 MB** |
| [Short public live session](docs/verification.md#build-148-public-live-return), 58 s after Home | — | 154.41 MB |
| [Three exits after seek previews](docs/verification.md#build-148-and-143-seek-preview-comparison), 15 s after Home | 208.41–220.37 MB (143) | 153.64–179.69 MB |

The half-hour test used the same local stream after three short casts. Memory fell by 11.06 MB compared with build 117 and remained **11.79 MB over budget**. All 1,800 playback checks passed and all 30 picture pairs showed movement. The separate public live session resumed automatically in about two seconds.

</details>

[Diagnostics](docs/verification.md#page-residency-after-updateend) found that many pages stayed resident where the native allocator appeared to have free space. The allocating function is still unknown. Next, trace allocations and releases around the first media buffer write and recovery from short stalls, compare with downloads alone, then repeat the playback tests without instrumentation. Check memory and resume behavior on a physical TV once device testing is authorized.

## Playback limitations

- A backup line can go offline while you are away and delay reconnection. Some public streams [timed out during playback](docs/verification.md#build-140-interrupted-public-live-session). Choose Retry if the player stops on the error screen.
- If playback repeatedly stops on the simulator, try a fresh simulator boot. In one [audio output failure](docs/verification.md#build-117-interrupted-run-and-audio-control), restarting only the app did not help.
- A [1440p120 live stream](docs/verification.md#high-frame-rate-case-and-a-ts-only-room) stuttered on the simulator. Choose a lower frame rate or quality if the room offers one. Some TS playlists timed out on both lines. Try another room or retry later.

## Using the remote

- Browse popular videos as a guest. Open Channels for recommendations, rankings, categories, local resume and account libraries. Search by video, creator, series or live room. The Live screen offers categories, followed rooms and keyword search. Enter a room number in Live search or paste a room link to open it directly.
- Hold OK on a card and release to open its menu. Press OK again to choose an action. Use left and right to preview a seek, OK to commit and Back to cancel. Quick seek is optional. Hold OK during VOD for temporary 2× speed. Use the speed menu if the remote does not deliver release events.
- Up opens playback controls. Down opens the episode, chapter, creator and reply panel. Choose DASH quality and audio or two subtitle tracks. In the full edition, live chat and on-screen messages are independent.
- During live playback, the quality menu shows your preference, the tier supplied by Bilibili and the current line. After a temporary downgrade, the app checks for your preferred tier while playback continues. Automatic startup attempts share 35 seconds. Choose Retry to start a new attempt. Availability depends on account permissions, region, source and hardware.
- After Home, an active live room reconnects automatically. A paused room and on-demand video wait for confirmation. If Vega stopped the app, the return window is 30 minutes for live and 24 hours for video. A cast must be sent again.
- Scan a QR code for account libraries. In the full edition, cast from a trusted local network to **BiliTV Vega · Fire TV**. Turn the receiver off on the Cast screen. Translation, account progress sync and community segment lookup are optional. Read the privacy policy before enabling them.

## Check and build

Use Docker Desktop on Apple Silicon or Docker with Compose on Linux. The build runs in a local linux/amd64 container. It downloads Vega SDK 2.0.15159 and Amazon Shaka 4.16.13-r1.2, checks the pinned downloads and builds the player with Node 22, Python 3 and Java 21. See [Amazon's build instructions](https://developer.amazon.com/docs/vega/2.0/media-player-shaka-player). Keep SDK and player files local.

```sh
sh docker/check.sh
docker compose run --build --rm -T -e BUILD_NUMBER=167 build sh docker/build.sh
docker compose run --build --rm -T -e BUILD_NUMBER=167 -e VEGA_TARGET=aarch64 build sh docker/build.sh
```

Use a clean checkout and run one target at a time. Only verified packages are copied into `dist/`. The ARMv7 package targets the TV. AArch64 targets the Apple Silicon virtual device. Increase the manifest and npm versions and the build number for an upgrade. See [verification](docs/verification.md) for the exact build evidence.

These commands build local full edition 167. For viewer 166, replace `-e BUILD_NUMBER=167` with `-e VEGA_PROFILE=viewer -e BUILD_NUMBER=166`. The viewer filename starts with `bilibili-vega-viewer-`. Settings shows the edition next to the version. Keep development builds separate from published packages.

For host tests, use Node 22.14 or newer and `npm ci --ignore-scripts`. Run `npm run typecheck`, `npm test`, `npm run test:client`, `npm run test:soak` and `npm run test:viewer`. The type gate checks all project files and compares the known vendor declaration diagnostics against a pinned list.

## Sideload

Get the package and its matching `.sha256` file from [GitHub Releases](https://github.com/yichuan-huang/bilibili-vega/releases) or build them locally. The example uses the ARMv7 files in `dist/`. For downloaded files, use your download directory instead.

Install and activate the host Vega SDK. Pair an authorized device in developer mode. Confirm the architecture, verify the digest and inspect installed applications before installing. Stop if this package is already present unless you intend to upgrade it. Supply the actual device serial in place of `DEVICE`.

```sh
vega device list
vega device is-app-installed -d DEVICE -a com.yichuanhuang.bilibilivega.main
cd dist
shasum -a 256 -c bilibili-vega-1.0.2-154-armv7.vpkg.sha256
vega device install-app -d DEVICE -p bilibili-vega-1.0.2-154-armv7.vpkg
vega device launch-app -d DEVICE -a com.yichuanhuang.bilibilivega.main
```

For a new simulator instance, use the AArch64 file with `VVD_PATH` and `VEGA_CLI` set to the local virtual-device root and SDK CLI. Run `sh tools/simulator.sh dist/bilibili-vega-1.0.2-154-aarch64.vpkg`. On an unavailable service, retry from the catalog or switch source. If casting fails, confirm that the TV is in the foreground, Cast is enabled and the phone is on the same network.

If several otherwise playable clips lose sound and show error 3 on one simulator, try another clip, then restart the virtual device. Keep the existing profile intact. In [one simulator trial](docs/verification.md#interrupted-order-control-and-audio-isolation) the audio output failed across two app versions. The error code alone cannot identify the cause.

## Credits

Based on [iori10500/bilitv-vega-tv 0.8.7](https://github.com/iori10500/bilitv-vega-tv/tree/425a121da69a6955fbab64af98539f4f77e86770), including adaptations from bili-webos. This independent project is licensed under [MIT](LICENSE). See [third-party notices](THIRD_PARTY_NOTICES.md) for component terms. Bilibili, Amazon and their marks belong to their respective owners.
