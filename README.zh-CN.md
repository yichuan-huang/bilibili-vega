# BiliTV Vega

[English](README.md) · [架构](Architecture.md) · [隐私说明](docs/privacy.html) · [验证记录](docs/verification.md) · [模拟器测试](docs/simulator.md)

这是面向第三代 Fire TV Stick 4K 和 Vega OS 2.x 的第三方哔哩哔哩电视客户端。使用 React Native for Vega、W3C Media、Amazon Shaka 和 C++ 内存回收模块。独立包名为 `com.yichuanhuang.bilibilivega`，可以与上游原版共存。默认简体中文，设置中可切换英语、西班牙语或跟随电视语言。

## [下载 1.0.2 · 精简版 178 与完整版 179](https://github.com/yichuan-huang/bilibili-vega/releases/tag/v1.0.2-builds-178-179)

只看直播和点播，选**精简版**。还需要弹幕、直播聊天或投屏接收，选**完整版**。完整版默认在前台开启投屏接收，请在可信局域网使用，也可以在投屏页关闭。

| 设备 | 精简版 178 | 完整版 179 |
| --- | --- | --- |
| 第三代 Fire TV Stick 4K | [ARMv7](https://github.com/yichuan-huang/bilibili-vega/releases/download/v1.0.2-builds-178-179/bilibili-vega-viewer-1.0.2-178-armv7.vpkg) · [校验](https://github.com/yichuan-huang/bilibili-vega/releases/download/v1.0.2-builds-178-179/bilibili-vega-viewer-1.0.2-178-armv7.vpkg.sha256) | [ARMv7](https://github.com/yichuan-huang/bilibili-vega/releases/download/v1.0.2-builds-178-179/bilibili-vega-1.0.2-179-armv7.vpkg) · [校验](https://github.com/yichuan-huang/bilibili-vega/releases/download/v1.0.2-builds-178-179/bilibili-vega-1.0.2-179-armv7.vpkg.sha256) |
| Apple Silicon 上的 Vega 模拟器 | [AArch64](https://github.com/yichuan-huang/bilibili-vega/releases/download/v1.0.2-builds-178-179/bilibili-vega-viewer-1.0.2-178-aarch64.vpkg) · [校验](https://github.com/yichuan-huang/bilibili-vega/releases/download/v1.0.2-builds-178-179/bilibili-vega-viewer-1.0.2-178-aarch64.vpkg.sha256) | [AArch64](https://github.com/yichuan-huang/bilibili-vega/releases/download/v1.0.2-builds-178-179/bilibili-vega-1.0.2-179-aarch64.vpkg) · [校验](https://github.com/yichuan-huang/bilibili-vega/releases/download/v1.0.2-builds-178-179/bilibili-vega-1.0.2-179-aarch64.vpkg.sha256) |

下载一个安装包和配套的校验文件，[校验后再安装](#安装)。两个版本与[上次发布的 154](https://github.com/yichuan-huang/bilibili-vega/releases/tag/v1.0.2) 使用相同的包名和应用版本号，无法并排安装。切换版本需要另装对应的包，尚未验证能否直接覆盖，尤其是从 179 换到 178。

四个包均通过完整性检查。播放仅在 AArch64 模拟器上测试，未在实体机安装。两版的[后台内存都可能超过 150 MB](#后台内存与下一步计划)，反复进出直播间后尤为明显。

## 精简版与画质选择

[两个版本](docs/verification.md#viewer-profile-and-web-quality)都保留字幕、章节、视频评论回复、切换线路和播放恢复。精简版移除了弹幕、直播聊天和投屏。默认构建为完整版。

播放时按**上键 → 画质**，查看当前视频或直播间的档位。档位名称来自哔哩哔哩网页播放接口。点播没有可播放轨道的档位会标为不可用，直播只列出当前房间兼容的 HLS 线路所提供的档位。账号权限、地区、片源和设备解码能力都会影响播放。之前保存的偏好不会给新片源额外添加档位。

例如，访客进入某个 CS2 直播间时，选「原画」或「蓝光」，服务器仍可能返回和「自动」相同的「超清」。播放器会边播边确认，实际档位没变且播放正常时，就沿用当前线路和解码器。如果某一档只能通过 AV1 播放，而系统无法确认硬件加速，客户端会优先使用其他可用的兼容线路，并显示实际画质。

## 后台内存与下一步计划

**两版的后台内存仍可能超过 [Amazon 公布的 150 MB 预算](https://developer.amazon.com/docs/vega/2.0/faq)。** 离开应用期间，系统可能结束进程。下表为 AArch64 模拟器的主进程 PSS 均值，单位为十进制 MB。除特别标注外，均在按 Home 后第 58 秒测量。实体机尚未安装或测试。

按返回键退出直播间时，播放器会在视频画面移除前开始释放资源，直接返回列表。对兼容的 fMP4 直播流，播放器会用起播分片识别媒体格式，每次进入可少下载一个分片。

| 本地 1080p60 直播 | 此前精简版 | 本次精简版 |
| --- | ---: | ---: |
| [进出同一直播间 12 次](docs/verification.md#changing-live-buffer-duration)，旧版 2 轮、新版 6 轮 | 173.57 MB | 165.35 MB |
| [快速交替进出两个直播间 12 次](docs/verification.md#when-to-start-live-prefetch)，各 6 轮 | 164.39 MB | 174.92 MB |
| [交替进出 20 次，再在列表和系统主页各停留 5 分钟](docs/verification.md#five-minutes-at-home-after-twenty-switches)，各 2 轮，每轮取最后一分钟的中位数 | 176.96 MB | 170.56 MB |
| [交替进出 36 次](docs/verification.md#comparing-36-live-switches-without-probes)，各 2 轮 | 166.29 MB | 169.64 MB |

**后台内存仍未达标。** 快速换房后新版多占了 10.53 MB，在列表和系统主页各停留 5 分钟后少占了 6.40 MB。[另一组对照](docs/verification.md#same-bytes-on-one-or-six-players)固定写入缓冲区的数据，连续播放一次后后台占用 134.21 MB，分六次播放后为 150.13 MB。

在每轮进出 36 次的测试中，两版共 144 次进入均观察到动态画面，返回时焦点都回到了原卡片。新版每次少下载一个分片。两版各有 70 次重复进入，起播超过 1 秒的次数从 8 次降到 1 次。视频输出端记录的缓冲区释放失败消息从 100 条降到 1 条。消息数量无法用来推算仍占用内存的缓冲区数量。

[精简版 178 连续观看公开 CS2 直播 30 分钟](docs/verification.md#public-cs2-on-viewer-178)，1,800 次播放状态检查全部通过，30 组画面均有变化。按 Home 后的主进程 PSS 为 **159.05 MB**，返回时 **2.84 秒**自动恢复。这些采样无法确认实际声音和帧率。

在[另一个公开 CS2 直播间](docs/verification.md#repeating-twelve-public-cs2-visits)，两版使用相同画质，各完成两轮测试，每轮进出 12 次。后台 PSS 均值从**精简版 166 的 172.26 MB 升至 178 的 176.90 MB**。两版都短暂出现过音视频状态缺失，48 次进入均观察到画面变化，返回焦点正确。公网直播内容和网络条件随时间变化。

[完整版 179 进出同一直播间](docs/verification.md#full-edition-cs2-check)后测得 181.73 MB，与精简版 178 的差距大多在播放前就已存在。[点播同一视频](docs/verification.md#matched-guest-video-on-178-and-179)后，精简版为 148.95 MB，完整版为 152.57 MB。两版返回时都等待确认后才继续播放。

<details>
<summary>此前精简版的内存对照</summary>

| 测试场景 | 优化前的精简版 | 优化后的精简版 |
| --- | ---: | ---: |
| [连续 6 次切到同一实际画质](docs/verification.md#controlled-tier-changes-and-repeated-returns)，相同本地片源，两轮平均 | 161.42 MB | **141.55 MB** |
| [公开 CS2 直播半小时](docs/verification.md#public-playback-on-viewer-166)，不同房间 | 162.66 MB | 161.29 MB |
| 以上直播结束后观看[同一条访客视频](docs/verification.md#public-playback-on-viewer-166) | 170.21 MB | 167.42 MB |

固定片源的画质切换测试中，每轮解码器启动次数从 7 次降到 1 次。[单独对照](docs/verification.md#private-removal-controls)显示，移除弹幕和直播聊天后，后台内存约少 8 MB，其中大部分差异在开始播放前就已存在。移除投屏缩小了安装包，额外的内存收益不稳定。公网直播结果受房间和网络影响。精简版 166 的半小时测试中，1,800 次采样有 15 次播放状态不完整，从主页返回后 2.04 秒自动恢复。

</details>

<details>
<summary>此前 1.0.2 构建 154 的内存对照</summary>

build 154 沿用 build 148 测试过的应用代码。[发布验证记录](docs/verification.md#release-102-build-154)分别列出了包校验和播放实测结果。

| 模拟器测试场景 | 较早的本地构建 | build 148 |
| --- | ---: | ---: |
| [1080p60 HLS 播放半小时](docs/verification.md#build-148-sustained-hls)，按 Home 后第 58 秒 | 172.85 MB（117） | **161.79 MB** |
| [短时公开直播](docs/verification.md#build-148-public-live-return)，按 Home 后第 58 秒 | — | 154.41 MB |
| [点播预览进度后以三种方式退出](docs/verification.md#build-148-and-143-seek-preview-comparison)，按 Home 后第 15 秒 | 208.41–220.37 MB（143） | 153.64–179.69 MB |

半小时对照使用同一本地视频流，开始前均进行了三次短投屏。后台占用比 build 117 下降 11.06 MB，**仍超出预算 11.79 MB**。1,800 次播放状态检查全部通过，30 组画面均有变化。另一次公开直播测试中，从主页返回后约 2 秒自动恢复播放。

</details>

**精简版开发进展，尚未发布。** 去掉常规播放器控件后，[最小播放器](docs/verification.md#same-package-minimal-player-results)仍能复现内存增长。[退出后的测量](docs/verification.md#what-remained-after-quiet-cleanup)发现，部分原生堆空间已经可以复用，却仍占用物理内存。现有数据无法证明解码器泄漏。

精简版退出直播后，列表连续 2.3 秒没有遥控器输入时，会请求内存分配器归还更多空闲页。按 Home 后，还会尝试释放[经检查可按需重新加载的媒体库文件页](Architecture.md#idle-media-files)。这能降低进程 PSS，系统仍可能缓存这些文件。

进入同一公开 CS2 直播间 12 次后，未加诊断探针的精简版 234 在模拟器上按 Home 58 秒后测得 **145.22 MB**，已发布的 178 两次均值为 **177.56 MB**。公网内容会变化，单次低于 150 MB 不代表实体机能稳定达标。上方已发布的安装包没有变化。详见[最新模拟器结果和后续验证项](docs/verification.md#viewer-live-memory-checkpoint)。实体机测试仍需单独授权。

## 播放限制

- 备用线路失效可能延长重连时间。部分公开直播会在[播放中超时](docs/verification.md#build-140-interrupted-public-live-session)，停在错误页时可选择「重试」。
- 模拟器反复中断播放时，可以尝试重新启动模拟器。一次[音频输出故障](docs/verification.md#build-117-interrupted-run-and-audio-control)中，单独重启应用未能解决问题。
- [一路 1440p120 直播](docs/verification.md#high-frame-rate-case-and-a-ts-only-room)在模拟器上有卡顿。如果房间提供其他档位，可尝试较低帧率或画质。部分 TS 播放列表在两条线路上均超时，可换房间或稍后重试。

## 遥控器操作

- 访客可浏览热门视频。通过栏目访问推荐、排行榜、分区、本地续播和账号片库。搜索支持视频、UP 主、番剧和直播间。直播页提供分区、关注和关键词入口。在直播搜索中输入房间号，或粘贴直播间链接，即可直接打开。
- 在卡片上长按 OK，松开后显示菜单，再按一次 OK 执行选中的操作。左右键预览进度，OK 确认，返回取消。可在设置开启快跳。点播时长按 OK 临时加速到 2 倍，松开恢复原速。遥控器无法提供释放事件时可使用倍速菜单。
- 上键打开播放设置，下键打开选集、章节、UP 主和评论回复。支持 DASH 选轨和双字幕。完整版的直播聊天栏与屏上弹幕可独立开启。
- 直播画质菜单分别显示首选画质、哔哩哔哩实际返回的档位和线路。临时降档后，客户端会在继续播放的同时检查能否恢复首选画质。启动直播时，一轮自动尝试最长 35 秒，超时后可以手动重试。可用档位取决于账号、地区、片源和设备。
- 从主页返回时，正在播放的直播自动重连，暂停的直播和点播等待确认。如果系统已终止应用，直播可在 30 分钟内恢复，点播可在 24 小时内恢复。投屏需要重新发起。
- 扫码登录后访问账号片库。完整版可在可信局域网中选择「BiliTV Vega · Fire TV」投屏。可在投屏页关闭接收。翻译、账号历史同步和社区片段查询默认关闭，开启前请阅读隐私说明。

## 检查与构建

在 Apple Silicon 上使用 Docker Desktop，或在 Linux 上使用 Docker Compose。本地构建容器下载并核对 Vega SDK 2.0.15159 和 Amazon Shaka 4.16.13-r1.2，使用 Node 22、Python 3 和 Java 21 编译播放器。详见 [Amazon 构建说明](https://developer.amazon.com/docs/vega/2.0/media-player-shaka-player)。

```sh
sh docker/check.sh
docker compose run --build --rm -T -e BUILD_NUMBER=179 build sh docker/build.sh
docker compose run --build --rm -T -e BUILD_NUMBER=179 -e VEGA_TARGET=aarch64 build sh docker/build.sh
```

以上命令构建本地完整版 179。将 `-e BUILD_NUMBER=179` 替换为 `-e VEGA_PROFILE=viewer -e BUILD_NUMBER=178` 即可构建精简版 178。文件名以 `bilibili-vega-viewer-` 开头，设置页会在版本号旁显示“精简版”。请把开发包与已发布的安装包分开保存。

请在干净的源码快照上依次构建。通过校验的包和摘要保存在 `dist/`，详见[构建记录和 SHA-256 校验值](docs/verification.md#local-packages-178-and-179)。ARMv7 用于电视，AArch64 用于 Apple Silicon 模拟器。升级时递增 manifest、npm 版本和构建号。宿主机可用 Node 22.14 以上版本执行 `npm ci --ignore-scripts`、`npm run typecheck`、`npm test`、`npm run test:client`、`npm run test:soak` 和 `npm run test:viewer`。

## 安装

从 [GitHub Releases](https://github.com/yichuan-huang/bilibili-vega/releases) 下载安装包和配套的 `.sha256` 文件，也可以自行构建。下例使用 `dist/` 下的精简版 178 ARMv7 文件。安装完整版 179 时，请在校验和安装命令中同时替换文件名。如果使用下载的文件，请切换到实际下载目录。

在宿主机安装并激活 Vega SDK，配对已授权的开发设备。确认架构、包摘要和现有安装状态。若同包名已存在，确认要升级后再继续。将 `DEVICE` 替换为实际序列号。

```sh
vega device list
vega device is-app-installed -d DEVICE -a com.yichuanhuang.bilibilivega.main
cd dist
shasum -a 256 -c bilibili-vega-viewer-1.0.2-178-armv7.vpkg.sha256
vega device install-app -d DEVICE -p bilibili-vega-viewer-1.0.2-178-armv7.vpkg
vega device launch-app -d DEVICE -a com.yichuanhuang.bilibilivega.main
```

新模拟器实例请在项目根目录设置 `VVD_PATH` 和 `VEGA_CLI`，分别指向模拟器目录和 SDK 命令，再运行 `sh tools/simulator.sh dist/bilibili-vega-viewer-1.0.2-178-aarch64.vpkg`。完整版投屏失败时先确认电视处于前台、投屏开关已开启、手机和电视在同一网络。

如果模拟器中多个原本能播放的片源突然没有声音并报错 3，可以先换片源，再重启模拟器，保留原有数据。在[一次模拟器测试](docs/verification.md#interrupted-order-control-and-audio-isolation)中，新旧两个版本都遇到了音频输出故障。仅凭错误码无法确定原因。

## 来源与许可

基于 [iori10500/bilitv-vega-tv 0.8.7](https://github.com/iori10500/bilitv-vega-tv/tree/425a121da69a6955fbab64af98539f4f77e86770)，包含 bili-webos 的移植逻辑。项目采用 [MIT](LICENSE)，其他组件沿用各自的[许可声明](THIRD_PARTY_NOTICES.md)。相关商标归各自权利人所有。
