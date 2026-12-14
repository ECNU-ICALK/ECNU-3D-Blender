# 网页导览开发

只想参观校园，直接下载 [ECNU-Tour.html](https://github.com/ECNU-ICALK/ECNU-3D-Blender/releases/download/v1.2.0/ECNU-Tour.html)，用新版 Chrome 打开即可。

按 **B** 输入楼名、学院、设施或校图编号。选择「到这里步行」后，可在三维环境中自由走动。「环绕俯瞰」支持拖动旋转、滚轮缩放，按 Esc 落地。搜索结果中的“计算机学院”指向理科大楼，另有一栋“计算机楼”。

在校园鸟瞰图选中「理科大楼」开始正门导览。用 **W A S D** 自由移动，按 **M** 打开地图，切换到「全校地图 · 自选起点」后可点击道路或选择 8 个预设地点。**L** 暂停或恢复人车动画，**R** 返回正门。

## 在本地构建

1. 安装 Node.js 20.10 或更高版本，克隆本仓库。
2. 将上面的 `ECNU-Tour.html` 放到 `web/` 目录，与 `package.json` 放在一起。构建时从该文件读取模型全景和贴图。
3. 在仓库根目录运行以下命令。

```sh
cd web
npm ci
npm run build
```

打开生成的 `web/build/ECNU-Tour.html`。首次安装依赖需要联网，导览本身可离线使用。也可以在 `web/` 中运行 `npm run build -- /path/to/ECNU-Tour.html`，直接指定下载文件的位置。

## 修改后重建

以更改大草坪的导览词为例，打开 [src/config.js](src/config.js)，找到 `intros` 中的编号 `28`，修改文字并重新运行 `npm run build`。打开构建结果，点击大草坪，或在浏览器地址栏末尾加上 `#28` 后重新加载。编号 `74` 对应校园鸟瞰，`61` 对应正门，`73` 对应理科大楼平台，`18` 对应 B112。

| 想了解的内容 | 建议阅读 |
| --- | --- |
| 院系检索、目录、模型预览与位置 | [directory.js](src/directory.js)、[atlas.json](src/atlas.json) |
| 机位、地标、室内讲解与标记坐标 | [config.js](src/config.js) |
| 键盘、触控、自动带路和标记投影 | [app.js](src/app.js) 中的 `loop`、`follow` 和 `project` |
| 路线里程、障碍检测和离开主路后的返程寻路 | [path.js](src/path.js) |
| 桥拱和两段台阶的高度变化 | [heights.js](src/heights.js) |
| 校园模型、植被实例、光照与全景贴图 | [renderer.js](src/renderer.js) 和 [surface.js](src/surface.js) |
| 骑行、步行、慢跑和公交动画 | [life.js](src/life.js)、[people.js](src/people.js)、[bus.js](src/bus.js) 和 [paths.json](src/paths.json) |
| 叶片、地面细节和建筑立面 | [foliage.js](src/foliage.js)、[groundDetails.js](src/groundDetails.js) 和 [facades.js](src/facades.js) |
| 室内网格按需解码和走动范围 | [interior.js](src/interior.js) |
| 地图、界面和手机适配 | [map.js](src/map.js)、[index.html](src/index.html) 和 [tour.css](src/tour.css) |

## 模型与路线数据

- `cam.json` 的每项依次是名称、位置 x/y/z、视线方向 dx/dy/dz 和焦距。平面角用 `atan2(dx, dy)` 计算，仰角为 `asin(dz)`。全景像素的正中央位于水平线上，初始俯仰和视场在 `app.js` 的 `view` 里调整。
- `route.json` 保存 46 个路线点，单位为米。室外采用 Blender 的局部坐标，Z 轴朝上。行走时按水平里程插值，眼高由脚下高度加 1.62 米得到。修改路线时一并复核 `app.js` 中的里程提示、地图和障碍物。
- `mesh.bin.gz` 和 `chunks.json` 描述室外网格，`leaf.bin.gz` 和 `trees.json` 描述树木及地被，`inside.bin.gz` 包含室内网格和障碍框。二进制数据保留导览使用的 gzip 压缩，加载时由浏览器解码。
- `block.bin.gz` 包含主线附近的 10 厘米碰撞网格和覆盖校区的 20 厘米碰撞网格，`ao.bin.gz` 记录环境遮蔽，`map.svg` 是底图。
- `refs.json` 和 `indoorRef.json` 记录校方公开资料的链接。网页数据不包含外部参考实拍的原图。

## 修改楼宇或道路

[src/atlas.json](src/atlas.json) 中的 `key` 关联地点，`tag` 是校图编号，`poly` 是平面轮廓，`walk` 依次给出起点 x、y，注视点 x、y 和俯仰角（弧度）。`units` 分别列出各单位的使用记录与来源。仅有资料的条目没有步行入口。记录的平面坐标来自局部投影，地理数据遵循 [ODbL](../docs/CREDITS.md)。

在 `web/` 下可运行以下命令。改变树位、道路、导览路线或碰撞数据后，重新生成返程方向图，再校验并构建网页。只改说明文字时不必重新寻路。

```sh
node scripts/return-grid.mjs
node scripts/return-grid.mjs --check
npm run build
```

[返程脚本](scripts/return-grid.mjs)按 0.4 米间距建立连通图，优先经过道路。自动带路时，地图上的绿色虚线标出如何接回红色主线。少数院落和球场与主路隔开，用户可选择切换到附近可通行处，或留在原地。此功能仅适用于模型。

## 导出可编辑的外观部件

[examples/parts.mjs](examples/parts.mjs) 从四组 Three.js 建模示例生成顶点带颜色的 PLY 文件。安装依赖后即可单独运行，不需要下载导览网页。

```sh
node examples/parts.mjs
node examples/parts.mjs 文科大楼
node examples/parts.mjs 夏雨岛
node examples/parts.mjs --all
```

第一行列出名称，中间两行分别按关键词导出，最后一行导出 51 组。可在 Blender 中导入 `build/parts/` 下的 PLY 文件。选中物体后按小键盘句点聚焦，在实体模式的着色菜单中将颜色改为「属性」。每组保留校园坐标，只包含新增外观或室外构件。完整材质与主体在 Blender 源工程中。

## 构建原理

[scripts/data.mjs](scripts/data.mjs) 从发行版 HTML 的 `script#store` 读取 JSON，复用 41 个模型全景、全景缩略图、320 张目录预览、反射贴图和天空。三维网格、路线、镜头、地图与说明来自本仓库的 `data/`。脚本只读取数据，不执行下载文件中的代码，也不会把图片单独写入源码目录。

[scripts/build.mjs](scripts/build.mjs) 使用 esbuild 打包程序，再将样式、程序、许可和数据写入一个 HTML。完整可编辑的三维场景请下载 [Blender 源工程](https://github.com/ECNU-ICALK/ECNU-3D-Blender/releases/download/v1.2.0/ECNU-Zhongbei.blend)。

## 资料与依赖

地图数据来自 [OpenStreetMap 贡献者](https://www.openstreetmap.org/copyright)，采用 ODbL。天空来自 [Poly Haven](https://polyhaven.com/a/kloofendal_38d_partly_cloudy_puresky)，采用 CC0。Three.js 与 esbuild 版本由 `package-lock.json` 固定。导览中的「实拍依据」可打开对应校方图文，权利归原作者。
