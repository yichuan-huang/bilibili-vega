# BiliTV Vega

[简体中文](README.zh-CN.md) · [Architecture](Architecture.md) · [Privacy](PRIVACY.md) · [Verification](docs/verification.md) · [Simulator tests](docs/simulator.md)

A community Bilibili client for the third-generation Fire TV Stick 4K with Vega OS 2.x. It uses React Native for Vega, W3C Media, Amazon's Shaka integration and a C++ casting module. Its package ID is `com.yichuanhuang.bilibilivega`, separate from the upstream app. The interface starts in Simplified Chinese. English, Spanish and the TV locale are available in Settings.

Playback and remote checks use the AArch64 Vega simulator. The ARMv7 TV package has passed build and package checks. Actual Fire TV memory, frame rate and audio sync still need hardware measurements. See [the current results](docs/verification.md#current-results).

**Known limitations**

- The simulator still exceeds [Amazon's 150 MB background budget](https://developer.amazon.com/docs/vega/2.0/faq) after sustained playback. Vega may stop the app while you are away. The published build 90 reached [179 and 205 MiB of main-process PSS](docs/verification.md#build-90-cs2-category-and-home) after two public broadcasts. In a [30-minute test with the same local stream](docs/verification.md#build-148-sustained-hls), background PSS at 58 seconds was 172.85 MB on build 117, 161.85 MB on build 140 and 161.79 MB on build 148.
- Seeking can leave a large preview image in memory. Local build 148 requests a smaller image for supported videos. In [three tests on the same episode](docs/verification.md#build-148-and-143-seek-preview-comparison), it used 41–55 MB less background memory than build 143. The preview may look softer or take longer to appear. If it fails to load, the app retries the original size. Playback quality is unchanged.
- [One public stream on local build 148](docs/verification.md#build-148-public-live-return) resumed automatically in about two seconds. Six returns on build 140 took about 1.8–3.8 seconds, including [three after 30 minutes of playback](docs/verification.md#build-140-completed-public-live-session). Some public streams [timed out during playback](docs/verification.md#build-140-interrupted-public-live-session). Choose Retry if the player stops on the error screen. The player can [remember a working backup line](docs/verification.md#return-with-a-stale-backup) for up to two minutes. A failed backup can delay reconnection.
- If playback repeatedly stops on the simulator, try a fresh simulator boot. In one [audio output failure](docs/verification.md#build-117-interrupted-run-and-audio-control), restarting only the app did not help.
- A [1440p120 live stream](docs/verification.md#high-frame-rate-case-and-a-ts-only-room) stuttered on the simulator. Choose a lower frame rate or quality if the room offers one. Some TS playlists timed out on both lines. Try another room or retry later.

## Using the remote

- Browse popular videos as a guest. Open Channels for recommendations, rankings, categories, local resume and account libraries. Search by video, creator, series or live room. The Live screen offers categories, followed rooms and keyword search. Enter a room number in Live search or paste a room link to open it directly.
- Hold OK on a card and release to open its menu. Press OK again to choose an action. Use left and right to preview a seek, OK to commit and Back to cancel. Quick seek is optional. Hold OK during VOD for temporary 2× speed. Use the speed menu if the remote does not deliver release events.
- Up opens playback controls. Down opens the episode, chapter, creator and reply panel. Choose DASH quality and audio, two subtitle tracks and danmaku settings. Live chat and on-screen messages are independent.
- During live playback, the quality menu shows your preference, the tier supplied by Bilibili and the current line. After a temporary downgrade, the app checks for your preferred tier while playback continues. Automatic startup attempts share 35 seconds. Choose Retry to start a new attempt. Availability depends on account permissions, region, source and hardware.
- After Home, an active live room reconnects automatically. A paused room and on-demand video wait for confirmation. If Vega stopped the app, the return window is 30 minutes for live and 24 hours for video. A cast must be sent again.
- Scan a QR code for account libraries. Cast from a trusted local network to **BiliTV Vega · Fire TV**. Turn the receiver off on the Cast screen. Translation, account progress sync and community segment lookup are optional. Read the privacy policy before enabling them.

## Check and build

Use Docker Desktop on Apple Silicon or Docker with Compose on Linux. The build runs in a local linux/amd64 container. It downloads Vega SDK 2.0.15159 and Amazon Shaka 4.16.13-r1.2, checks the pinned downloads and builds the player with Node 22, Python 3 and Java 21. See [Amazon's build instructions](https://developer.amazon.com/docs/vega/2.0/media-player-shaka-player). Keep SDK and player files local.

```sh
sh docker/check.sh
docker compose run --build --rm -T build sh docker/build.sh
docker compose run --build --rm -T -e VEGA_TARGET=aarch64 build sh docker/build.sh
```

Use a clean checkout and run one target at a time. Only verified packages are copied into `dist/`. The ARMv7 package targets the TV. AArch64 targets the Apple Silicon virtual device. Increase the manifest and npm versions and the build number for an upgrade. See [verification](docs/verification.md) for the exact build evidence.

For host tests, use Node 22.14 or newer and `npm ci --ignore-scripts`. Run `npm run typecheck`, `npm test`, `npm run test:client` and `npm run test:soak`. The type gate checks all project files and compares the known vendor declaration diagnostics against a pinned list.

## Sideload

Get the package and its matching `.sha256` file from [GitHub Releases](https://github.com/yichuan-huang/bilibili-vega/releases) or build them locally. The example uses the ARMv7 files in `dist/`. For downloaded files, use your download directory instead.

Install and activate the host Vega SDK. Pair an authorized device in developer mode. Confirm the architecture, verify the digest and inspect installed applications before installing. Stop if this package is already present unless you intend to upgrade it. Supply the actual device serial in place of `DEVICE`.

```sh
vega device list
vega device is-app-installed -d DEVICE -a com.yichuanhuang.bilibilivega.main
cd dist
shasum -a 256 -c bilibili-vega-1.0.1-90-armv7.vpkg.sha256
vega device install-app -d DEVICE -p bilibili-vega-1.0.1-90-armv7.vpkg
vega device launch-app -d DEVICE -a com.yichuanhuang.bilibilivega.main
```

For a new simulator instance, use the AArch64 file with `VVD_PATH` and `VEGA_CLI` set to the local virtual-device root and SDK CLI. Run `sh tools/simulator.sh dist/bilibili-vega-1.0.1-90-aarch64.vpkg`. On an unavailable service, retry from the catalog or switch source. If casting fails, confirm that the TV is in the foreground, Cast is enabled and the phone is on the same network.

If several otherwise playable clips lose sound and show error 3 on one simulator, try another clip, then restart the virtual device. Keep the existing profile intact. In [one simulator trial](docs/verification.md#interrupted-order-control-and-audio-isolation) the audio output failed across two app versions. The error code alone cannot identify the cause.

## Credits

Based on [iori10500/bilitv-vega-tv 0.8.7](https://github.com/iori10500/bilitv-vega-tv/tree/425a121da69a6955fbab64af98539f4f77e86770), including adaptations from bili-webos. This independent project is licensed under [MIT](LICENSE). See [third-party notices](THIRD_PARTY_NOTICES.md) for component terms. Bilibili, Amazon and their marks belong to their respective owners.
