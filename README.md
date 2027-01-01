# BiliTV Vega

[简体中文](README.zh-CN.md) · [Architecture](Architecture.md) · [Privacy](PRIVACY.md) · [Verification](docs/verification.md) · [Simulator tests](docs/simulator.md)

A community Bilibili client for the third-generation Fire TV Stick 4K with Vega OS 2.x. It uses React Native for Vega, W3C Media, Amazon's Shaka integration and a C++ memory helper. Its package ID is `com.yichuanhuang.bilibilivega`, separate from the upstream app. The interface starts in Simplified Chinese. English, Spanish and the TV locale are available in Settings.

## [Download 1.0.2 · Viewer 178 and Full 179](https://github.com/yichuan-huang/bilibili-vega/releases/tag/v1.0.2-builds-178-179)

Choose **Viewer** for live streams and videos. Choose **Full** if you also want danmaku, live chat or a cast receiver. In Full, the receiver is on by default in the foreground. Use a trusted network or disable it in Cast.

| Target | Viewer 178 | Full 179 |
| --- | --- | --- |
| Fire TV Stick 4K (3rd generation) | [ARMv7](https://github.com/yichuan-huang/bilibili-vega/releases/download/v1.0.2-builds-178-179/bilibili-vega-viewer-1.0.2-178-armv7.vpkg) · [SHA-256](https://github.com/yichuan-huang/bilibili-vega/releases/download/v1.0.2-builds-178-179/bilibili-vega-viewer-1.0.2-178-armv7.vpkg.sha256) | [ARMv7](https://github.com/yichuan-huang/bilibili-vega/releases/download/v1.0.2-builds-178-179/bilibili-vega-1.0.2-179-armv7.vpkg) · [SHA-256](https://github.com/yichuan-huang/bilibili-vega/releases/download/v1.0.2-builds-178-179/bilibili-vega-1.0.2-179-armv7.vpkg.sha256) |
| Apple Silicon Vega simulator | [AArch64](https://github.com/yichuan-huang/bilibili-vega/releases/download/v1.0.2-builds-178-179/bilibili-vega-viewer-1.0.2-178-aarch64.vpkg) · [SHA-256](https://github.com/yichuan-huang/bilibili-vega/releases/download/v1.0.2-builds-178-179/bilibili-vega-viewer-1.0.2-178-aarch64.vpkg.sha256) | [AArch64](https://github.com/yichuan-huang/bilibili-vega/releases/download/v1.0.2-builds-178-179/bilibili-vega-1.0.2-179-aarch64.vpkg) · [SHA-256](https://github.com/yichuan-huang/bilibili-vega/releases/download/v1.0.2-builds-178-179/bilibili-vega-1.0.2-179-aarch64.vpkg.sha256) |

Download one package and its matching checksum. [Verify the file before installation](#sideload). Both editions share the app ID and version number with [build 154](https://github.com/yichuan-huang/bilibili-vega/releases/tag/v1.0.2). They cannot be installed side by side. Switching editions requires a different package. In-place switching, especially from 179 to 178, is untested.

All four packages passed integrity checks. Playback was tested only on the AArch64 simulator. [Background memory can exceed 150 MB](#background-memory-and-next-steps) in either edition, especially after repeated live visits.

## Viewer edition and quality selection

[Both editions](docs/verification.md#viewer-profile-and-web-quality) support subtitles, chapters, video replies, line switching and playback recovery. Viewer leaves out danmaku, live chat and casting. Full is the default build.

Press **Up → Quality** to see the current video's or room's tiers. The names come from Bilibili's web playback response. A video tier with no usable track appears as unavailable. Live choices come from the room's compatible HLS streams. Account entitlements, region, source and codec support can change what plays. A saved preference from another title cannot add an extra choice.

In one guest CS2 room, choosing Original or Blu-ray still returned the same tier as Auto. The viewer keeps that stream playing while it checks the request. It only replaces a healthy decoder when the delivered tier changes. If a live tier requires AV1 and Vega cannot confirm acceleration, the app prefers another compatible stream when available. The menu still shows the actual quality.

## Background memory and next steps

**Both editions can still exceed [Amazon's 150 MB background budget](https://developer.amazon.com/docs/vega/2.0/faq).** Vega may stop the app while you are away. The table gives mean main-process PSS on the AArch64 simulator, in decimal MB, 58 seconds after Home unless noted. The Fire TV Stick remains untested.

Pressing Back to leave a live room starts shutdown while the video surface is still present. The library opens without waiting for shutdown. On compatible fMP4 streams the player can use the first playable fragment to identify the stream, saving a download on each visit.

| Local 1080p60 stream | Earlier viewer | Updated viewer |
| --- | ---: | ---: |
| [12 visits to one room](docs/verification.md#changing-live-buffer-duration), 2 earlier and 6 updated runs | 173.57 MB | 165.35 MB |
| [12 rapid visits alternating between rooms](docs/verification.md#when-to-start-live-prefetch), 6 runs each | 164.39 MB | 174.92 MB |
| [20 alternating visits, then 5 minutes each in the library and on Home](docs/verification.md#five-minutes-at-home-after-twenty-switches), 2 runs each, final-minute medians | 176.96 MB | 170.56 MB |
| [36 alternating visits](docs/verification.md#comparing-36-live-switches-without-probes), 2 runs each | 166.29 MB | 169.64 MB |

**Memory remained above target.** Switching quickly left 10.53 MB more in the background. After the two five-minute waits the updated viewer used 6.40 MB less. In a [separate test with identical media writes](docs/verification.md#same-bytes-on-one-or-six-players), one continuous session left 134.21 MB and six separate sessions left 150.13 MB.

In the 36-visit test, all 144 visits showed moving pictures and restored focus to the right card. The updated viewer saved one download per visit. Starts taking over one second fell from 8 to 1 across 70 repeat entries per build. The video output logged 100 failed buffer releases on the earlier build and 1 on the updated build. These messages cannot tell us how many buffers remained in memory.

In [30 minutes of public CS2 on viewer 178](docs/verification.md#public-cs2-on-viewer-178), all 1,800 playback checks and 30 picture pairs passed. PSS was **159.05 MB** after Home. Live resumed automatically in **2.84 s**. These samples cannot verify audible output or frame rate.

In [a separate public CS2 room](docs/verification.md#repeating-twelve-public-cs2-visits), each build completed two runs of 12 visits at the same quality. Mean background PSS rose from **172.26 MB on 166 to 176.90 MB on 178**. Both builds briefly lost audio and video status. All 48 visits showed picture changes and returned to the original card. The broadcast and network varied over time.

[Full 179 in the same room](docs/verification.md#full-edition-cs2-check) ended at 181.73 MB. Most of the difference from viewer 178 was already present before playback. On [the same on-demand video](docs/verification.md#matched-guest-video-on-178-and-179), viewer 178 used 148.95 MB and full 179 used 152.57 MB. Both waited for confirmation before resuming.

<details>
<summary>Earlier viewer measurements</summary>

| Scenario | Earlier viewer | Updated viewer |
| --- | ---: | ---: |
| [Six choices returning the same live tier](docs/verification.md#controlled-tier-changes-and-repeated-returns), two-run means on identical local media | 161.42 MB | **141.55 MB** |
| [30 minutes of public CS2](docs/verification.md#public-playback-on-viewer-166), different rooms | 162.66 MB | 161.29 MB |
| [Same guest video](docs/verification.md#public-playback-on-viewer-166) after those broadcasts | 170.21 MB | 167.42 MB |

The controlled quality test cut decoder starts from seven to one per run. In a [separate removal test](docs/verification.md#private-removal-controls), omitting danmaku and chat saved about 8 MB at Home. Most of that difference was present before playback. Removing casting shrank the package without a consistent additional memory saving. Public results vary by stream and session. The half-hour on viewer 166 had 15 incomplete media readings out of 1,800 and resumed automatically in 2.04 s.

</details>

<details>
<summary>Earlier 1.0.2 build 154 memory comparison</summary>

Build 154 uses the application code tested in build 148. The [release checks](docs/verification.md#release-102-build-154) distinguish package verification from playback tests.

| Simulator test | Earlier local build | Build 148 |
| --- | ---: | ---: |
| [30 minutes of 1080p60 HLS](docs/verification.md#build-148-sustained-hls), 58 s after Home | 172.85 MB (117) | **161.79 MB** |
| [Short public live session](docs/verification.md#build-148-public-live-return), 58 s after Home | — | 154.41 MB |
| [Three exits after seek previews](docs/verification.md#build-148-and-143-seek-preview-comparison), 15 s after Home | 208.41–220.37 MB (143) | 153.64–179.69 MB |

The half-hour test used the same local stream after three short casts. Memory fell by 11.06 MB compared with build 117 and remained **11.79 MB over budget**. All 1,800 playback checks passed and all 30 picture pairs showed movement. The separate public live session resumed automatically in about two seconds.

</details>

**Unreleased viewer work.** A [minimal player](docs/verification.md#same-package-minimal-player-results) reproduced the growth even without the normal controls. [Measurements after cleanup](docs/verification.md#what-remained-after-quiet-cleanup) found resident space in native heaps that the allocator could reuse. This does not establish a decoder leak.

The viewer now asks the allocator to return more free pages after 2.3 seconds without input in the library. After Home it can also release [verified, reloadable media library pages](Architecture.md#idle-media-files). This can lower process PSS while the system keeps the files cached.

After 12 visits to the same public CS2 card, one uninstrumented simulator run on viewer 234 measured **145.22 MB** at Home +58 s. Published viewer 178 averaged **177.56 MB** in two runs. The live content varied. One run below 150 MB cannot guarantee the hardware budget. The published downloads above are unchanged. See the [latest simulator measurements and remaining checks](docs/verification.md#viewer-live-memory-checkpoint). Hardware testing requires separate authorization.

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
docker compose run --build --rm -T -e BUILD_NUMBER=179 build sh docker/build.sh
docker compose run --build --rm -T -e BUILD_NUMBER=179 -e VEGA_TARGET=aarch64 build sh docker/build.sh
```

Use a clean checkout and run one target at a time. Only verified packages are copied into `dist/`. The ARMv7 package targets the TV. AArch64 targets the Apple Silicon virtual device. Increase the manifest and npm versions and the build number for an upgrade. See the [build records and SHA-256 digests](docs/verification.md#local-packages-178-and-179).

These commands build local full edition 179. For viewer 178, replace `-e BUILD_NUMBER=179` with `-e VEGA_PROFILE=viewer -e BUILD_NUMBER=178`. The viewer filename starts with `bilibili-vega-viewer-`. Settings shows the edition next to the version. Keep development builds separate from published packages.

For host tests, use Node 22.14 or newer and `npm ci --ignore-scripts`. Run `npm run typecheck`, `npm test`, `npm run test:client`, `npm run test:soak` and `npm run test:viewer`. The type gate checks all project files and compares the known vendor declaration diagnostics against a pinned list.

## Sideload

Get the package and its matching `.sha256` file from [GitHub Releases](https://github.com/yichuan-huang/bilibili-vega/releases) or build them locally. The example uses Viewer 178 for ARMv7 in `dist/`. For Full 179, substitute its filename in both commands. For downloaded files, use your download directory instead.

Install and activate the host Vega SDK. Pair an authorized device in developer mode. Confirm the architecture, verify the digest and inspect installed applications before installing. Stop if this package is already present unless you intend to upgrade it. Supply the actual device serial in place of `DEVICE`.

```sh
vega device list
vega device is-app-installed -d DEVICE -a com.yichuanhuang.bilibilivega.main
cd dist
shasum -a 256 -c bilibili-vega-viewer-1.0.2-178-armv7.vpkg.sha256
vega device install-app -d DEVICE -p bilibili-vega-viewer-1.0.2-178-armv7.vpkg
vega device launch-app -d DEVICE -a com.yichuanhuang.bilibilivega.main
```

For a new simulator instance, use the AArch64 file with `VVD_PATH` and `VEGA_CLI` set to the local virtual-device root and SDK CLI. Run `sh tools/simulator.sh dist/bilibili-vega-viewer-1.0.2-178-aarch64.vpkg`. On an unavailable service, retry from the catalog or switch source. In Full, if casting fails, confirm that the TV is in the foreground, Cast is enabled and the phone is on the same network.

If several otherwise playable clips lose sound and show error 3 on one simulator, try another clip, then restart the virtual device. Keep the existing profile intact. In [one simulator trial](docs/verification.md#interrupted-order-control-and-audio-isolation) the audio output failed across two app versions. The error code alone cannot identify the cause.

## Credits

Based on [iori10500/bilitv-vega-tv 0.8.7](https://github.com/iori10500/bilitv-vega-tv/tree/425a121da69a6955fbab64af98539f4f77e86770), including adaptations from bili-webos. This independent project is licensed under [MIT](LICENSE). See [third-party notices](THIRD_PARTY_NOTICES.md) for component terms. Bilibili, Amazon and their marks belong to their respective owners.
