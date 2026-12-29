# Zf Studio

[打开 Zf Studio](https://suemarsr.github.io/zf-studio/) · [下载单文件网页版](https://raw.githubusercontent.com/SueMarsR/zf-studio/gh-pages/index.html)

给黑色 Nikon Z f 和 Z5II 试装四支 NIKKOR Z 镜头。在浏览器里转动机身、比较镜头大小、给器材布光，再拍一张产品照。

[直接试装 Z5II + 50mm f/1.8 S](https://suemarsr.github.io/zf-studio/?body=z5ii&lens=50) · [同一支镜头装在 Z f 上](https://suemarsr.github.io/zf-studio/?body=zf&lens=50)

![黑色 Nikon Z5II 搭配 50mm f/1.8 S 的网页截图](docs/preview.png)

## 打开网页

使用支持 WebGL 2 的浏览器打开[在线版](https://suemarsr.github.io/zf-studio/)。离线使用时，可将页面保存为单个 HTML 文件，或从源码构建后打开 `dist/index.html`。这个文件包含程序、三维模型和渲染所需的代码，可以单独复制或放到静态网站。没有账号、后台服务、统计脚本和远程素材请求。

## 扩展器材

运行 `npm run demo` 后，打开本机的 `dist/adapter-demo.html`。示例额外提供一支虚拟镜头和两只虚拟转接环，用来体验换环、按同一机身卡口叠合和重量联动。正式版提供四支原生镜头。

新增器材只需在 [镜头目录](src/gear/lenses) 或 [转接环目录](src/gear/adapters) 放入对应的 JSON 文件并构建。两类器材各自拥有数据和三维模型。同一支镜头可以搭配不同的环，同一个环也可以给多支镜头使用。参见 [添加镜头与转接环](docs/gear.md)。

## 试一遍

1. 点击预览左上角的机身名称切换 **Nikon Z f** 和 **Nikon Z5II**。换机身时保留当前镜头、转接环和焦距。
2. 选择 **24–120mm**，切到侧面，把焦距从 24 mm 拖到 120 mm。镜筒会分两段伸出。点直尺可以看机身宽度、镜头长度和最大直径。换上 **180–600mm**，变焦环会转动，镜筒保持原长。
3. 选择 **俯视 → 放大拨盘**，点击、水平拖动或滚动 Z f 的 ISO、快门、曝光补偿拨盘，或 Z5II 的拍摄模式拨盘。也可以从「机身拨盘」下方的菜单直接选档。
4. 打开 **叠合对比**，给 A、B 分别选机身与镜头，拖动黄线。点「同镜头比机身」，B 组会用另一台机身装上 A 组的镜头与转接环。两套组合用同一台虚拟摄影机、同一比例和同一卡口中心。打开「轮廓差异」后，绿色代表只有 A 占据的区域，橙色代表只有 B 占据的区域。
5. 打开 **创意影棚**，选择「蓝调时刻」，点「找高光」再点镜筒。网页根据点击处的表面法线计算主光方向。用移动工具调整构图，点「拍照导出」预览并保存 PNG。照片沿用画面宽高比，长边 2048 像素，隐藏按钮、标尺、网格和拖动手柄。

拖动旋转，滚轮或双指缩放，Shift 加拖动平移，双击或双点复位。键盘 1–5 切换斜视、正面、侧面、俯视和背面，空格开关自动旋转，Esc 退出全屏。

## 器材和模拟范围

两台黑色机身均为 Nikon Z 卡口。机身重量含电池与存储卡。镜头长度自卡口面起算，未加遮光罩，尺寸和重量均为约值。

| 机身及尼康规格 | 宽 × 高 × 厚 | 机身重量 |
| --- | --- | ---: |
| [Nikon Z f](https://imaging.nikon.com/imaging/lineup/mirrorless/z_f/) | 144 × 103 × 49 mm | 710 g |
| [Nikon Z5II](https://imaging.nikon.com/imaging/lineup/mirrorless/z5_2/) | 134 × 100.5 × 72 mm | 700 g |

| 镜头及尼康规格 | 最大直径 × 收起长度 | 单镜重量 | 搭配 Z f | 搭配 Z5II |
| --- | --- | ---: | ---: | ---: |
| [NIKKOR Z 24–120mm f/4 S](https://imaging.nikon.com/imaging/lineup/lens/z-mount/z_24-120mmf4s/) | 84 × 118 mm | 630 g | 1340 g | 1330 g |
| [NIKKOR Z 35mm f/1.2 S](https://imaging.nikon.com/imaging/lineup/lens/z-mount/z_35mmf12s/) | 90 × 150 mm | 1060 g | 1770 g | 1760 g |
| [NIKKOR Z 180–600mm f/5.6–6.3 VR](https://imaging.nikon.com/imaging/lineup/lens/z-mount/z_180-600mmf56-63_vr/) | 110 × 315.5 mm | 2140 g，含脚架环 | 2850 g | 2840 g |
| [NIKKOR Z 50mm f/1.8 S](https://imaging.nikon.com/imaging/lineup/lens/z-mount/z_50mmf18s/) | 76 × 86.5 mm | 415 g | 1125 g | 1115 g |

- 模型用几何体、材质与程序化贴图生成。机身轮廓、细小开关、刻字、镀膜、接触阴影和地面反射均为视觉近似。请勿用预览测算机械装配公差。
- 单机模式会自动调整取景以容纳整套器材。比较物理大小请用叠合模式。对比会保留试装时设定的焦距，规格表列出镜头收起时的长度。
- 24–120mm 的最长伸出量按 [CameraLabs 的实测](https://www.cameralabs.com/nikon-z-24-120mm-f4-s-review/) 取 55 mm，中间焦段采用对数插值。Z f 搭配 180–600mm 时的顶屏光圈参考 [Imaginated 的分段数据](https://www.imaginated.com/list/lens/review/nikon-z-180-600mm-f5-6-6-3-vr/) 近似显示。
- 拨盘仅演示外观与档位，参考尼康的[曝光](https://onlinemanual.nikonimglib.com/zf/zh-cn/exposure_33.html)和 [ISO 感光度](https://onlinemanual.nikonimglib.com/zf/zh-cn/iso_sensitivity_35.html)说明。网页不会连接真实相机。焦距控制镜身的机械状态，影棚曝光单独控制产品照的亮度。网页没有模拟镜头拍摄外部场景时的视角、景深和成像质量。

## 参考视频

[分段分析与交互取舍](docs/reference.md) 记录了参考片中的操作及其网页实现。

## 开发

推荐 Node.js 22 或更新版本。首次安装依赖需要访问 npm。

```sh
npm ci
npm run dev
```

默认预览地址为 [http://127.0.0.1:4173](http://127.0.0.1:4173)。也可打开 [本机转接示例](http://127.0.0.1:4173/adapter-demo.html)。修改 src 下的器材参数后会重新构建，刷新浏览器即可。可通过 PORT 环境变量修改端口。

| 命令 | 用途 |
| --- | --- |
| `npm run build` | 用 esbuild 生成离线单文件 dist/index.html |
| `npm run demo` | 单独生成转接示例 dist/adapter-demo.html |
| `npm test` | 验证器材参数、卡口、装配、变焦和尺寸，并用 Chrome 在断网环境下检查桌面与触控布局、试装、叠合、点选高光和导出 |
| `npm run format` | 使用 Prettier 整理源文件 |

测试使用 playwright-core，默认调用本机安装的 Google Chrome。也可以将 CHROME_PATH 指向支持 WebGL 2 的 Chromium 可执行文件。

### GitHub Pages

`main` 保存项目源码。GitHub Pages 从 `gh-pages` 分支的根目录发布，分支只包含正式版 `index.html` 和 `.nojekyll`。更新源码后需重新构建并发布该分支。

### 代码结构

- [src/gear](src/gear) 存放器材记录、配对规则与装配器。[src/catalog.js](src/catalog.js) 管理组合选择、焦距、拨盘档位和视角。
- [scripts/build-page.mjs](scripts/build-page.mjs) 读取并校验器材清单，再打包为单文件网页。
- [Z f](src/body.js) 与 [Z5II](src/bodies/z5ii.js) 使用独立模型。[镜头](src/lenses.js) 和 [转接环](src/adapters.js) 在各自的入口注册。单位是毫米，卡口中心为原点，镜头朝 +Z，向上为 +Y。
- [src/stage.js](src/stage.js) 管理 Three.js 场景、视角、灯光、卡口对齐与导出。[src/finish.js](src/finish.js) 合成布景、倒影和比较画面。
- [src/app.js](src/app.js) 处理指针、触控和键盘输入，[src/controls.js](src/controls.js) 管理不同模式的设置面板。
- [test](test) 覆盖器材校验、独立装配和离线交互。

## 许可

源代码使用 [MIT 许可证](LICENSE)。打包页面包含 Three.js 的 MIT 许可声明。项目独立制作，与尼康公司无隶属或赞助关系。Nikon、NIKKOR 等商标归各自权利人所有，代码许可证不授予相关商标权。
