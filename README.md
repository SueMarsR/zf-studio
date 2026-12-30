# Zf Studio

[打开 Zf Studio](https://suemarsr.github.io/zf-studio/) · [下载单文件网页版](https://raw.githubusercontent.com/SueMarsR/zf-studio/gh-pages/index.html)

给黑色 Nikon Z f 和 Z5II 试装八支 NIKKOR Z 镜头、六支手动精选镜头，以及三款各有黑银两色的 M 口镜头。在浏览器里转动机身、比较镜头大小、给器材布光，再拍一张产品照。

[直接试装 Z5II + 50mm f/1.8 S](https://suemarsr.github.io/zf-studio/?body=z5ii&lens=50) · [同一支镜头装在 Z f 上](https://suemarsr.github.io/zf-studio/?body=zf&lens=50)

![黑色 Nikon Z5II 搭配 50mm f/1.8 S 的网页截图](docs/preview.png)

## 打开网页

使用支持 WebGL 2 的浏览器打开[在线版](https://suemarsr.github.io/zf-studio/)。离线使用时，可将页面保存为单个 HTML 文件，或从源码构建后打开 `dist/index.html`。这个文件包含程序、三维模型和渲染所需的代码，可以单独复制或放到静态网站。没有账号、后台服务、统计脚本和远程素材请求。

## 镜头收藏

在试装画面点「已拥有」或「想要」。另选一项可以移动分类，点已选项可以取消收藏。镜头卡片左上角的绿色器材包和粉色心形分别对应两个分类。点顶部「收藏」可按状态筛选，或在「全部镜头」中直接更改记录。点镜头图片或名称返回试装。

- Z f 和 Z5II 共用收藏，换转接环时保留标记。黑、银镜身版本分别记录。
- 每个浏览器独立保存清单。网页不会把收藏上传至公开站点或自动附加到照片和网址。在线版和本地 HTML 的浏览器存储相互独立。
- 可在试装网址末尾加 `#owned=镜头ID,镜头ID` 初始化「已拥有」。只在这个浏览器从未保存过清单时生效。打开后页面会移除该片段。原始链接包含指定的镜头 ID，转发前请注意。
- 换设备或清除网站数据前，可在「收藏」中导出 JSON，在另一台设备上导入。导入时合并已有记录，重复镜头采用文件中的分类，跳过当前镜头库没有的 ID。浏览器禁用存储时，可在关闭页面前导出临时清单。

## 尼克尔 Z 定焦

[Z f 试装 85mm f/1.8 S](https://suemarsr.github.io/zf-studio/?body=zf&lens=85) · [在 Z5II 上试装](https://suemarsr.github.io/zf-studio/?body=z5ii&lens=85)

选择「尼克尔 Z」→「定焦装机图」，在同一比例下对照六支定焦。可在 [Z f](https://suemarsr.github.io/zf-studio/?body=zf&lens=85&lineup=1) 和 [Z5II](https://suemarsr.github.io/zf-studio/?body=z5ii&lens=85&lineup=1) 之间切换，点击任意图片试装。

![黑色 Z f 搭配 20、28 SE、35、40 SE、50 和 85 mm 定焦镜头](docs/nikkor-primes-zf.png)

## M 口镜头与转接环

[打开 Z5II 装机图](https://suemarsr.github.io/zf-studio/?body=z5ii&lens=leica-35-black&lineup=1) · [打开黑色 Z f 装机图](https://suemarsr.github.io/zf-studio/?body=zf&lens=leica-35-black&lineup=1) · [Z f 试装银色 35mm 配黑环](https://suemarsr.github.io/zf-studio/?body=zf&lens=leica-35-silver&adapter=shoten-black)

在「镜头试装」里点「M 口」→「装机图」。在上方切换 Z f 和 Z5II，镜头、配环和视角保持不变，两台机身共用取景比例。首次试装默认同色环。可以给单支镜头换环，也可以在装机图中统一预览黑环或银环，点图应用选中的组合。想直接比握柄和拨盘时，点「叠合对比」→「同镜头比机身」→「俯视」。

| 全画幅 M 口手动镜头（均有黑色和银色） | 单镜 | 含环安装长度 | Z5II 总重 | Z f 总重 |
| --- | ---: | ---: | ---: | ---: |
| [福伦达 COLOR-SKOPAR 21mm f/3.5 Aspherical Type II VM](https://www.cosina.co.jp/voigtlander/en/vm-mount/color-skopar-vintage-line-21mm-f3-5/) | 220 g | 41.8 mm | 1030 g | 1040 g |
| [徕卡 SUMMICRON-M 35mm f/2 ASPH.](https://leica-camera.com/sites/default/files/pm-14463-Datenblatt_Summicron-M-2_35mm_e.pdf) | 252 g | 47.5 mm | 1062 g | 1072 g |
| [徕卡 SUMMILUX-M 50mm f/1.4 ASPH. 近摄版](https://leica-camera.com/en-int/photography/lenses/m/leica-summilux-m-50-f14-asph-black/technical-specification) | 377 g | 约 64.6 mm | 1187 g | 1197 g |

- [SHOTEN LM-NZ M II](https://www.stkb.jp/shopdetail/000000002400/) 有黑色 B 和银色 S，约 110 g。按[法兰距差](https://kipon.nl/guides/flange-distance/)计入 11.8 mm，近摄机构的 9 mm 行程收起。环身直径按外观估算为 68 mm。环和镜头独立建模，卡口匹配仅供外观预览，实物个体的机械配合需另行确认。
- 按无穷远、无外置遮光罩或内置罩收起的状态展示。安装长度从机身卡口量到镜头前端。50mm 的原厂标称全长为 59.3 mm，根据[原厂图纸第 2 页](https://leica-camera.com/sites/default/files/pm-14169-EN_Datenblatt-Summilux-M-50---Classic.pdf#page=2)估算，法兰面以外约为 52.8 mm。合计重量含电池、存储卡和转接环。

### Nikon Z5II

![Z5II 上的三款 M 口镜头，黑色和银色各三支](docs/leica-m-z5ii.png)

### Nikon Z f

![黑色 Z f 上的三款 M 口镜头，黑色和银色各三支](docs/leica-m-zf.png)

## 手动精选

[查看黑色 Z f 搭配六支手动镜头](https://suemarsr.github.io/zf-studio/?body=zf&lens=septon-40&lineup=1) · [换成 Z5II](https://suemarsr.github.io/zf-studio/?body=z5ii&lens=septon-40&lineup=1)

![Nikon Z f 的六种手动镜头搭配](docs/manual-zf.png)

在「镜头试装」里点「手动精选」，再点「装机图」。六组画面共用取景比例和照明，可以从斜视、侧面和俯视对照。点击图中的镜头即可试装。各个镜头页签分别记住本次选中的镜头。

| 镜头与原厂资料 | 试装 | 安装长度 | 镜头重量 | 搭配 Z f 总重 |
| --- | --- | ---: | ---: | ---: |
| [福伦达 COLOR-SKOPAR 28mm f/2.8 Type II VM](https://www.cosina.co.jp/voigtlander/en/vm-mount/color-skopar-28mm-f2-8-aspherical-type-ii/) | [银色广角，含转接环](https://suemarsr.github.io/zf-studio/?body=zf&lens=skopar-28) | 35.3 mm | 106 g | 921 g |
| [福伦达 NOKTON classic 35mm f/1.4](https://www.cosina.co.jp/voigtlander/en/z-mount/nokton-classic-35mm-f1-4/) | [街头人文](https://suemarsr.github.io/zf-studio/?body=zf&lens=classic-35) | 41.6 mm | 250 g | 960 g |
| [福伦达 SEPTON 40mm f/2](https://www.cosina.co.jp/voigtlander/en/z-mount/septon-40mm-f2-aspherical/) | [轻便挂机](https://suemarsr.github.io/zf-studio/?body=zf&lens=septon-40) | 32 mm | 205 g | 915 g |
| [福伦达 NOKTON 40mm f/1.2](https://www.cosina.co.jp/voigtlander/en/z-mount/nokton-40mm-f1-2-aspherical/) | [夜景与环境人像](https://suemarsr.github.io/zf-studio/?body=zf&lens=nokton-40) | 53.9 mm | 351 g | 1061 g |
| [铭匠 TTArtisan 50mm f/2](https://www.ttartisan.com/?full-frame-lenses/TTArtisan-50-F2.html) | [轻便标头](https://suemarsr.github.io/zf-studio/?body=zf&lens=ttartisan-50) | 35 mm | 200 g | 910 g |
| [福伦达 NOKTON 75mm f/1.5](https://www.cosina.co.jp/voigtlander/en/z-mount/nokton-75mm-f1-5-aspherical/) | [中长焦人像](https://suemarsr.github.io/zf-studio/?body=zf&lens=nokton-75) | 75.9 mm | 530 g | 1240 g |

- 手动镜头按无穷远、最大光圈、未装遮光罩的外观绘制。总重含机身、电池、存储卡和所选转接环。数值为约值。铭匠按[焦点工房的 Z 口版本](https://item.rakuten.co.jp/auc-stkb/z-50mm-f2/)计算。
- 银色 28mm 用 [VM-Z 近摄转接环](https://www.cosina.co.jp/voigtlander/en/accessories/vm-z-close-focus-adapter/)，环重约 105 g。根据[两端法兰距](https://kipon.nl/guides/flange-distance/)，无穷远时的有效安装增量约为 27.8 − 16 = 11.8 mm。另有 5.5 mm 的近摄行程，页面按收起状态展示。型号可查[厂商适配表](https://www.cosina.co.jp/wp/wp-content/uploads/2021/10/202604-VM-Z-ENG.svg)。
- 四支福伦达原生 Z 卡口镜头带电子触点。无触点的组合在 Z f 机顶使用横线示意。手动镜头的对焦环和光圈环为静态模型。点「原厂资料」查看镜头的外部产品页，装机图本身由浏览器本地生成。

## 扩展器材

运行 `npm run demo` 后，打开本机的 `dist/adapter-demo.html`。示例额外提供一支虚拟镜头和两只虚拟转接环，用来体验换环、按同一机身卡口叠合和重量联动。正式版有十三支 Z 卡口镜头、一支经 VM-Z 转接的广角镜头，以及六个可换黑银转接环的 M 口镜头版本。

新增器材只需在 [镜头目录](src/gear/lenses) 或 [转接环目录](src/gear/adapters) 放入对应的 JSON 文件并构建。两类器材各自拥有数据和三维模型。同一支镜头可以搭配不同的环，同一个环也可以给多支镜头使用。参见 [添加镜头与转接环](docs/gear.md)。

## 试一遍

1. 在试装面板或装机图顶部切换 **Nikon Z f** 和 **Nikon Z5II**。换机身时保留当前镜头、转接环和焦距。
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
| [NIKKOR Z 85mm f/1.8 S](https://imaging.nikon.com/imaging/lineup/lens/z-mount/z_85mmf18s/) | 75 × 99 mm | 470 g | 1180 g | 1170 g |
| [NIKKOR Z 20mm f/1.8 S](https://imaging.nikon.com/imaging/lineup/lens/z-mount/z_20mmf18s/) | 84.5 × 108.5 mm | 505 g | 1215 g | 1205 g |
| [NIKKOR Z 28mm f/2.8 (SE)](https://imaging.nikon.com/imaging/lineup/lens/z-mount/z_28mmf28_se/) | 71.5 × 43 mm | 160 g | 870 g | 860 g |
| [NIKKOR Z 40mm f/2 (SE)](https://imaging.nikon.com/imaging/lineup/lens/z-mount/z_40mmf2_se/) | 71.5 × 45.5 mm | 170 g | 880 g | 870 g |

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
- [src/collection.js](src/collection.js) 负责本地收藏和备份， [src/favorites.js](src/favorites.js) 管理清单界面和跨标签页更新。
- [src/app.js](src/app.js) 处理指针、触控和键盘输入，[src/controls.js](src/controls.js) 管理不同模式的设置面板。
- [test](test) 覆盖器材校验、独立装配和离线交互。

## 许可

源代码使用 [MIT 许可证](LICENSE)。打包页面包含 Three.js 的 MIT 许可声明。项目独立制作，与尼康公司无隶属或赞助关系。Nikon、NIKKOR、Voigtländer、TTArtisan、Leica、SHOTEN 等商标归各自权利人所有，代码许可证不授予相关商标权。
