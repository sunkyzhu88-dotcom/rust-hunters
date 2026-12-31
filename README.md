# 锈原猎手 · Rust Hunters

**一辆旧战车，三张悬赏单。** 从风灯镇出发，沿赤砂公路寻找失联的送水车队。你可以追踪巡逻队，冲出空袭区，也可以把车停在地堡外，徒步进去找一枚能让主炮更强的核心。

[下载 Android 安装包和离线网页版](https://github.com/sunkyzhu88-dotcom/rust-hunters/releases) · [开源许可](LICENSE) · [开发与测试](#开发与测试)

![锈原猎手的标题画面，挂着红旗的旧战车停在落日下](docs/title.png)

Rust Hunters is an offline, real-time tank RPG for Android and desktop browsers. The game is in Simplified Chinese. Open `game/index.html` to play from source. No server or account is required.

## 开始游戏

- **安卓手机**　从 [Releases](https://github.com/sunkyzhu88-dotcom/rust-hunters/releases) 下载 `RustHunters-1.1.apk`。最低系统版本设为 Android 8.0，横屏游玩。应用使用内置资源和系统 WebView，没有申请联网权限。
- **浏览器**　下载单文件 `RustHunters-1.1.html`，用浏览器打开。也可以下载并解压仓库，直接打开 [game/index.html](game/index.html)，保留同目录下的脚本、样式和图片。
- **存档**　进度自动保存在本机。安卓应用和浏览器的存档各自独立。要从原版 APK 升级，请直接更新，先卸载会丢失本地存档。

| 沿公路探索 | 躲避风暴猎隼的空袭 |
| --- | --- |
| ![风灯镇外的公路、物资箱和巡逻队](docs/field.png) | ![风暴猎隼发起空袭，红圈标出即将被击中的位置](docs/combat.png) |

## 驾驶与战斗

| 操作 | 手机 | 键盘 |
| --- | --- | --- |
| 移动 | 拖动摇杆，探索时也可以点地面 | WASD 或方向键 |
| 地图与追踪 | 点地图或上方追踪目标 | M / T |
| 互动、上下车 | 靠近目标点右下角按钮 | E 或空格 / Q |
| 实时开火 | 按住开火，炮塔自动跟踪 | 按住空格 |
| 冲刺、维修 | 点冲刺或维修 | Shift 或 Q / R |
| 暂停 | 点右上角暂停 | Esc 或 P |

第一张悬赏单需要一份巡逻队线索。拿到后，先回镇免费整备，再追踪赤钳蝎王。看到红色预警就移出危险区。主炮每 1.85 秒补一发，装填时机枪仍能射击。暂停后返回标题可保留战况，选择撤退则会重置敌人。

三个区域共有 12 支巡逻队、3 名首领、9 个物资箱和 3 座地堡。到达第二座城镇后可以通过车库返回旧区域，补拿遗漏的核心。

## 开发与测试

游戏使用原生 JavaScript、Canvas 和 Web Audio。地图和精灵由程序绘制，标题插画由生成式 AI 辅助制作。游戏自带本地音效。

| 目录 | 内容 |
| --- | --- |
| [game](game) | 游戏入口、地图、实时战斗、触控与存档 |
| [android](android) | Android Activity、应用清单和图标 |
| [tools](tools) | 离线生成 APK 和单文件 HTML 的脚本 |
| [test](test) | 签名与包结构校验、触控通关、边界场景和存档迁移测试 |

### 本地构建

在项目根目录使用 Python 3.10 或更高版本。推荐在虚拟环境中安装依赖。

```sh
python -m pip install -r requirements.txt
python tools/build.py
```

输出文件在 `dist/`。首次构建时，工具会在 `.signing/` 生成本地测试密钥。请妥善保管该目录，切勿提交或公开。自行构建的 APK 使用独立签名，不能覆盖原发布包。离线打包器包含固定的启动代码和清单，修改 Java 或 XML 后请使用标准 Android 工程构建，或同步调整打包器。

也可使用 JDK 17、Android SDK 35 和 Gradle 8.9，在根目录运行 `gradle assembleDebug`。调试包使用独立的 `.dev` 应用 ID。仓库不包含 Gradle 发行包。

### 验证

使用 Node.js 24 校验 APK。浏览器测试使用 Playwright 和 Chromium。

```sh
node test/verify.cjs
python -m pip install -r requirements-dev.txt
python -m playwright install chromium
python test/edge.py
python test/play.py
```

`python test/preview.py` 输出游戏截图。可选的 `python test/upgrade.py` 需要将同一签名的 1.0 和 1.1 两个 APK 放在 `dist/`。

1.1 版已完成 Chromium 双指触控模拟通关、存档迁移和 APK 静态校验。尚未在安卓真机或安卓模拟器上验证安装和运行。标准 Gradle 构建路径也有待验证。

## 参与开发

欢迎提交 [Issue](https://github.com/sunkyzhu88-dotcom/rust-hunters/issues) 或 Pull Request。报告问题时请附上设备型号、系统或浏览器版本、所在区域和复现步骤。请勿附带账号信息、签名私钥或个人资料。

## 许可

本项目按 [MIT License](LICENSE) 开源。
