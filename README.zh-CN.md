# BiliTV Vega

[English](README.md) · [架构](Architecture.md) · [隐私说明](docs/privacy.html) · [验证记录](docs/verification.md) · [模拟器测试](docs/simulator.md)

这是面向第三代 Fire TV Stick 4K 和 Vega OS 2.x 的第三方哔哩哔哩电视客户端。使用 React Native for Vega、W3C Media、Amazon Shaka 和 C++ 投屏模块。独立包名为 `com.yichuanhuang.bilibilivega`，可以与上游原版共存。默认简体中文，设置中可切换英语、西班牙语或跟随电视语言。

## [下载 1.0.2 · build 154](https://github.com/yichuan-huang/bilibili-vega/releases/tag/v1.0.2)

第三代 Fire TV Stick 4K 选 **ARMv7**，Apple Silicon 上的 Vega 模拟器选 **AArch64**。请一并下载同名的 `.sha256` 文件，[校验后再安装](#安装)。两个安装包均已通过构建和完整性检查。尚未在实体机上安装，电视上的播放、内存、帧率和音画同步仍待验证。

本版随浏览进度加载封面，离开页面后清理已解码的图片，并在支持的视频上请求更小的进度预览图。预览图可能略模糊，加载失败时会重试原图，视频画质不变。返回直播间时，播放器会重新获取播放地址，两分钟内可优先尝试[最近可用的备用线路](docs/verification.md#return-with-a-stale-backup)。

## 精简版与画质选择

[本地开发版本](docs/verification.md#viewer-profile-and-web-quality)提供适合看直播和视频的**精简版**，移除了弹幕、直播聊天和投屏，保留字幕、章节、切换线路和播放恢复。默认构建仍为完整版。两个版本使用相同的应用 ID，无法并排安装。上面的公开版 1.0.2 尚未包含这些改动。

播放时按**上键 → 画质**，查看当前视频或直播间的档位。档位名称来自哔哩哔哩网页播放接口。点播没有可播放轨道的档位会标为不可用，直播只列出当前房间兼容的 HLS 线路所提供的档位。账号权限、地区、片源和设备解码能力都会影响播放。之前保存的偏好不会给新片源额外添加档位。

例如，访客进入某个 CS2 直播间时，选「原画」或「蓝光」，服务器仍可能返回和「自动」相同的「超清」。播放器会边播边确认，实际档位没变且播放正常时，就沿用当前线路和解码器。如果某一档只能通过 AV1 播放，而系统无法确认硬件加速，客户端会优先使用其他可用的兼容线路，并显示实际画质。

## 后台内存与下一步计划

**精简版的后台内存仍可能超过 [Amazon 公布的 150 MB 预算](https://developer.amazon.com/docs/vega/2.0/faq)。** 离开应用期间，系统可能结束进程。下表是 AArch64 模拟器按 Home 后第 58 秒的主进程 PSS，单位为十进制 MB。

| 测试场景 | 优化前的精简版 | 优化后的精简版 |
| --- | ---: | ---: |
| [连续 6 次切到同一实际画质](docs/verification.md#controlled-tier-changes-and-repeated-returns)，相同本地片源，两轮平均 | 161.42 MB | **141.55 MB** |
| [公开 CS2 直播半小时](docs/verification.md#public-playback-on-viewer-166)，不同房间 | 162.66 MB | 161.29 MB |
| 以上直播结束后观看[同一条访客视频](docs/verification.md#public-playback-on-viewer-166) | 170.21 MB | 167.42 MB |

固定片源测试中，每轮解码器启动次数从 7 次降到 1 次。[单独对照](docs/verification.md#private-removal-controls)显示，移除弹幕和直播聊天后，后台内存约少 8 MB，其中大部分差异在开始播放前就已存在。移除投屏缩小了安装包，额外的内存收益不稳定。公网直播结果受房间和网络影响，最新半小时的 1,800 次采样中有 15 次播放状态不完整，从主页返回后 2.04 秒自动恢复。本轮未安装或测试实体机。

[反复进出直播间](docs/verification.md#same-nominal-viewing-time-with-and-without-home)仍是重点问题。同样约 4 分钟的本地视频，连续播放后后台占用 138.79 MB，分 12 次进入后则为 164.90 MB，并多请求了 44 个媒体分片。下一步会分开测量重新缓冲和重启播放器的影响。

<details>
<summary>已发布版 1.0.2 的内存对照</summary>

build 154 沿用 build 148 测试过的应用代码。[发布验证记录](docs/verification.md#release-102-build-154)分别列出了包校验和播放实测结果。

| 模拟器测试场景 | 较早的本地构建 | build 148 |
| --- | ---: | ---: |
| [1080p60 HLS 播放半小时](docs/verification.md#build-148-sustained-hls)，按 Home 后第 58 秒 | 172.85 MB（117） | **161.79 MB** |
| [短时公开直播](docs/verification.md#build-148-public-live-return)，按 Home 后第 58 秒 | — | 154.41 MB |
| [点播预览进度后以三种方式退出](docs/verification.md#build-148-and-143-seek-preview-comparison)，按 Home 后第 15 秒 | 208.41–220.37 MB（143） | 153.64–179.69 MB |

半小时对照使用同一本地视频流，开始前均进行了三次短投屏。后台占用比 build 117 下降 11.06 MB，**仍超出预算 11.79 MB**。1,800 次播放状态检查全部通过，30 组画面均有变化。另一次公开直播测试中，从主页返回后约 2 秒自动恢复播放。

</details>

[诊断结果](docs/verification.md#page-residency-after-updateend)显示，许多仍然驻留的内存页落在推测已空闲的原生堆区域内，具体分配函数尚未确定。下一步将追踪首次写入媒体缓冲区以及卡顿恢复前后的内存分配和释放，与只下载、不播放的情况对照，再用不带诊断代码的包复测。获得授权后再验证实体机上的后台占用和恢复播放表现。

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
docker compose run --build --rm -T -e BUILD_NUMBER=167 build sh docker/build.sh
docker compose run --build --rm -T -e BUILD_NUMBER=167 -e VEGA_TARGET=aarch64 build sh docker/build.sh
```

以上命令构建本地完整版 167。将 `-e BUILD_NUMBER=167` 替换为 `-e VEGA_PROFILE=viewer -e BUILD_NUMBER=166` 即可构建精简版 166。文件名以 `bilibili-vega-viewer-` 开头，设置页会在版本号旁显示“精简版”。请把开发包与已发布的安装包分开保存。

请在干净的源码快照上依次构建。通过校验的包和摘要保存在 `dist/`。ARMv7 用于电视，AArch64 用于 Apple Silicon 模拟器。升级时递增 manifest、npm 版本和构建号。宿主机可用 Node 22.14 以上版本执行 `npm ci --ignore-scripts`、`npm run typecheck`、`npm test`、`npm run test:client`、`npm run test:soak` 和 `npm run test:viewer`。

## 安装

从 [GitHub Releases](https://github.com/yichuan-huang/bilibili-vega/releases) 下载安装包和配套的 `.sha256` 文件，也可以自行构建。下例使用 `dist/` 下的 ARMv7 文件。如果使用下载的文件，请切换到实际下载目录。

在宿主机安装并激活 Vega SDK，配对已授权的开发设备。确认架构、包摘要和现有安装状态。若同包名已存在，确认要升级后再继续。将 `DEVICE` 替换为实际序列号。

```sh
vega device list
vega device is-app-installed -d DEVICE -a com.yichuanhuang.bilibilivega.main
cd dist
shasum -a 256 -c bilibili-vega-1.0.2-154-armv7.vpkg.sha256
vega device install-app -d DEVICE -p bilibili-vega-1.0.2-154-armv7.vpkg
vega device launch-app -d DEVICE -a com.yichuanhuang.bilibilivega.main
```

新模拟器实例请在项目根目录设置 `VVD_PATH` 和 `VEGA_CLI`，分别指向模拟器目录和 SDK 命令，再运行 `sh tools/simulator.sh dist/bilibili-vega-1.0.2-154-aarch64.vpkg`。投屏失败时先确认电视处于前台、投屏开关已开启、手机和电视在同一网络。

如果模拟器中多个原本能播放的片源突然没有声音并报错 3，可以先换片源，再重启模拟器，保留原有数据。在[一次模拟器测试](docs/verification.md#interrupted-order-control-and-audio-isolation)中，新旧两个版本都遇到了音频输出故障。仅凭错误码无法确定原因。

## 来源与许可

基于 [iori10500/bilitv-vega-tv 0.8.7](https://github.com/iori10500/bilitv-vega-tv/tree/425a121da69a6955fbab64af98539f4f77e86770)，包含 bili-webos 的移植逻辑。项目采用 [MIT](LICENSE)，其他组件沿用各自的[许可声明](THIRD_PARTY_NOTICES.md)。相关商标归各自权利人所有。
