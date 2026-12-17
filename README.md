# 小绿漫游嘉庚 · 社区共建版

**骑上小绿，再逛一次我们的大学。**

[**下载电脑试玩包 · RC5（约 578 KB）**](https://github.com/xujiakang26-stack/xiaolv-jiageng-community/releases/download/v2.0.0-rc.5/xiaolv-jiageng-rc5.zip)　｜　[版本与校验信息](https://github.com/xujiakang26-stack/xiaolv-jiageng-community/releases/tag/v2.0.0-rc.5)　｜　[反馈校园细节或游戏问题](https://github.com/xujiakang26-stack/xiaolv-jiageng-community/issues/new/choose)

从中门出发，经过主三，在月亮桥看一次日落。也可以停下车，走进图书馆，拍一张只属于你的校园明信片。

![游戏实机封面](art/share.jpg)

基于 2.0 RC5 的个人非官方校园游戏。免账号，进度存本机。场景是艺术化重建，不能用来实地导航。这里提供的是**非商业源码共享**，不按允许自由商用的开源许可证发行。

## 只想玩

1. 下载上方的 **xiaolv-jiageng-rc5.zip**。GitHub 的 Code → Download ZIP 和 Source code 是开发用的源码包。
2. 完整解压，用电脑上支持 WebGL 2 的新版 Chrome 或 Edge 打开 **小绿漫游嘉庚.html**。无需安装和登录。请勿在聊天软件或压缩包中预览。
3. 点「开始骑行」，按 W 出发。想让小绿带路，按 N 选择十六站漫游。

<details>
<summary>复制给 WorkBuddy、Codex 或 Claude 的试玩提示词</summary>

```text
帮我在这台电脑上启动《小绿漫游嘉庚》。从 https://github.com/xujiakang26-stack/xiaolv-jiageng-community/releases/download/v2.0.0-rc.5/xiaolv-jiageng-rc5.zip 下载试玩包，解压到新文件夹，用 Chrome 或 Edge 打开“小绿漫游嘉庚.html”。无需安装依赖或登录，不要上传文件。若你不能操作电脑，请告诉我如何手动打开。
```

只有能操作本机文件与浏览器的助手才能代为启动。手动解压和打开同样可以玩。

</details>

| 想做什么 | 电脑怎么按 |
| --- | --- |
| 出发、转弯、加速、刹车 | WASD 或方向键，长按 Shift，空格刹车。F 巡航，J 车铃 |
| 下车、进楼、找路 | Q 上下车或离开室内，E 进入或互动，M 地图，R 回到路面 |
| 看风景、拍照 | 鼠标拖动环视，V 切换视角，L 换光线，P 摄影，O 录像 |
| 自动漫游 | N 开始十六站，方向键接管。看景时空格暂停，Esc 跳过 |
| 查看进度和设置 | K 校园记忆，H 设置与玩法。换电脑、浏览器或文件位置前先导出存档 |

手机推荐横握。左手转向，右手油门上滑加速，按下箭头刹停，松开再按倒车。下车后用摇杆走路。可在设置里交换左右手。手机文件预览可能无法运行，源码版另带[个人局域网试玩](#自己改游戏)工具。

## 想一起补校园

- 记得哪段坡、哪座桥和这里不一样？看看[建筑认领清单](docs/建筑认领清单.md)。一条写清站位、朝向和差别的反馈就有用，不必会建模。
- 改模型先看[新手指南](docs/新手开发指南.md)、[建模规范](docs/校园建模规范.md)、[地图校正](docs/校园地图校正规范.md)和[性能验收](docs/性能验收标准.md)。
- 读[贡献指南](CONTRIBUTING.md)。在自己的 Fork 改好后提交 PR，只有上游仓库所有者可以决定是否合并。合入原创内容前，维护人会请每位权利人单独确认[贡献者补充授权](CLA.md)，包括允许维护人商用和再许可。只玩、独立修改或报错都无需签署。

## 自己改游戏

源码包和试玩包分开提供。源码目录使用 Node.js 22，具体版本见 `.nvmrc`。首次安装依赖需要网络。只在新解压的独立源码目录中操作。

```sh
npm ci
npm run build
npm run release
npm start
```

打开终端显示的本地地址。`npm start` 只监听本机。按 Ctrl+C 停止。请勿双击 `dist/index.html`。如果旧版 `dist` 仍在，构建工具会拒绝混入不同版本，请给构建与启动命令指定同一个新的 `DIST` 目录。

| 命令 | 用途 |
| --- | --- |
| `npm run portable` | 生成可单独打开的 `play/小绿漫游嘉庚.html`，同步生成源码许可清单 `LICENSES.txt` |
| `npm run phone` | 先执行 `npm run release`。电脑和手机连同一可信 Wi-Fi，电脑打开终端显示的配对页，手机用系统相机扫码。用完停止服务，切勿把配对码发给别人 |
| `npm test` | 构建后检查包内容、许可、地图导出、离线启动、触摸模拟、骑行和步行 |
| `npm run test:game` | 原 RC5 开发版回归套件，需要根目录的开发版 `index.html` |
| `npm run test:guide` / `npm run test:site` | 测试路线、园区与触控，或发行包、站点与存档 |
| `npm run bench` | 六场景性能采样。CI 只作小样，正式比较以同条件本地实测为准 |

测试用本机 Chrome。若找不到浏览器，请将 `CHROME` 设为 Chrome 或 Chromium 可执行文件路径。开发版 `index.html` 有校正工具，勿将其作为试玩版。不要上传存档、真实照片、配对信息、依赖目录或临时产物。见[隐私与安全](SECURITY.md)。

## 哪些可以做

**可以**　免费本地玩、改代码、做非商业二创、分享游玩视频、提交改进。分享游戏改版时保留许可和署名，写明非官方及修改内容。自用无需申请。

**须另获授权**　售卖、收费代做、接广告或赞助、换皮变现、作为商业项目交付，或架设公开在线游戏等。详细边界以[社区非商业许可](LICENSE)为准。标识使用见[名称与署名](BRAND.md)。使用方还需核对适用的发布要求。

**独立许可**　[两项实机美术素材](ASSET_LICENSE.md)的可授权原创部分按 CC BY-NC-SA 4.0 分享。地图数据 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，[ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)，可取用 [campus.json](data/campus.json) 或从游戏设置导出。请查阅[地图说明](docs/geo.md)、[第三方许可](THIRD_PARTY_NOTICES.md)、[完整声明](LICENSES.txt)与[作品署名](CONTRIBUTORS.md)。
