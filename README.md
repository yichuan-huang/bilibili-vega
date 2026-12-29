# BiliTV Vega

[简体中文](README.zh-CN.md) · [Architecture](Architecture.md) · [Privacy](PRIVACY.md) · [Verification](docs/verification.md)

A community Bilibili client for the third-generation Fire TV Stick 4K with Vega OS 2.x. It uses React Native for Vega, W3C Media, Amazon's Shaka integration and a C++ casting module. Its package ID is `com.yichuanhuang.bilibilivega`, separate from the upstream app. The interface starts in Simplified Chinese. English, Spanish and the TV locale are available in Settings.

## Using the remote

- Browse popular videos as a guest. Open Channels for recommendations, rankings, categories, local resume and account libraries. Search by video, creator, series or live room. The Live screen offers category, following and keyword paths.
- Hold a card for its menu. Use left and right to preview a seek, OK to commit and Back to cancel. Quick seek is optional. Hold OK during VOD for temporary 2× speed. Use the speed menu if the remote does not deliver release events.
- Up opens playback controls. Down opens the episode, chapter, creator and reply panel. Choose DASH quality and audio, two subtitle tracks and danmaku settings. Live chat and on-screen messages are independent.
- Live recovery tries fresh addresses, rotates lines and can temporarily lower quality. The preferred quality is retried after stability. A live session resumes on return from Home. VOD waits for confirmation. Playback depends on account permissions, region, source and hardware support.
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

Install and activate the host Vega SDK. Pair an authorized device in developer mode. Confirm the architecture, verify the digest and inspect installed applications before installing. Stop if this package is already present unless you intend to upgrade it. Supply the actual device serial in place of `DEVICE`.

```sh
vega device list
vega device is-app-installed -d DEVICE -a com.yichuanhuang.bilibilivega.main
cd dist
shasum -a 256 -c bilibili-vega-1.0.0-9-armv7.vpkg.sha256
vega device install-app -d DEVICE -p bilibili-vega-1.0.0-9-armv7.vpkg
vega device launch-app -d DEVICE -a com.yichuanhuang.bilibilivega.main
```

For a new simulator instance, use the AArch64 file with `VVD_PATH` and `VEGA_CLI` set to the local virtual-device root and SDK CLI. Run `sh tools/simulator.sh dist/bilibili-vega-1.0.0-9-aarch64.vpkg`. On an unavailable service, retry from the catalog or switch source. If casting fails, confirm that the TV is in the foreground, Cast is enabled and the phone is on the same network.

## Credits

Based on [iori10500/bilitv-vega-tv 0.8.7](https://github.com/iori10500/bilitv-vega-tv/tree/425a121da69a6955fbab64af98539f4f77e86770), including adaptations from bili-webos. This independent project is licensed under [MIT](LICENSE). See [third-party notices](THIRD_PARTY_NOTICES.md) for component terms. Bilibili, Amazon and their marks belong to their respective owners.
