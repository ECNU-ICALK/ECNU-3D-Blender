# 从校门步行到理科大楼

用同一套校园几何练习两件事。先让相机平滑走过桥面、转弯和台阶，再将模型转换成浏览器能加载的网格、植被和碰撞数据。

## 生成 Blender 工程

使用 Blender 4.5 LTS 和 Python 3.9 或更新版本。启动脚本只用 Python 标准库。以下命令在本目录执行，假定 `blender` 已加入 PATH。也可在 `run.py` 之后、子命令之前加 `--blender "可执行文件路径"`。输入文件可写相对路径。

**快速体验**　下载 [04 步行工程](https://github.com/ECNU-ICALK/ECNU-3D-Blender/releases/download/archive-2026-12-15/ecnu-04-gate-walk.blend)，重建 05 版的 15 个镜头。

```sh
python3 run.py models ecnu-04-gate-walk.blend --from 04 --out tour-demo
```

**完整练习**　从[建模试稿合集](https://github.com/ECNU-ICALK/ECNU-3D-Blender/releases/download/archive-2026-12-15/ecnu-early-models.tar.xz)解出 `ecnu-study-07-walk-views.blend`。这条命令依次生成 07a、07b、04、05 及镜头表 `frames.json`。四份压缩工程共约 860 MB。输出目录必须是新目录，重复使用同一目录会停止，输入文件保持原样。

```sh
python3 run.py models ecnu-study-07-walk-views.blend --from 07 --out walk-demo
```

| 输入 → 输出 | 读哪段代码 | 在 Blender 里看什么 |
| --- | --- | --- |
| 07 → 07a | [入口修整](walkentry/addon.py) | 第 72、73 帧，观察路缘、两段踏步、入口平台和玻璃门 |
| 07a → 07b | [植被处理](walkentry/clear.py) | 第 68 帧，三株遮挡校训碑的悬铃木保留种植点，实例缩放至零 |
| 07b → 04 | [步行相机](walkentry/finish.py) | 第 80–4842 帧，以 46 个路线点计算水平里程、转角朝向与桥面高度。眼高约 1.62 米，台阶用短距离加权平均平滑 |
| 04 → 05 | [分镜与布景](tourblend/main.py) | 复制相机曲线并向后平移 769 帧。第 849–5611 帧连续步行，随后是双塔和五个室内视角。第 5708 帧开始切换室内光照 |

从中间步骤开始时，传入对应的试稿并将 `--from` 设为 `07a` 或 `07b`。早期版本的对象名、场景号和顶点索引参与计算，请使用对应版本。约 714.34 米为模型水平里程。计算机学院位于理科大楼，室内布景独立搭建，参观顺序未按实地楼层和走廊定位。

## 转换为网页数据

这一步另需 Node.js 20 或更新版本，无需安装 npm 包。使用刚生成的 07a 和仓库 [v1.0.0 地图数据](https://github.com/ECNU-ICALK/ECNU-3D-Blender/raw/refs/tags/v1.0.0/data/ECNU-Map-ODbL.zip)。也可使用试稿合集中的同名 07a。

```sh
python3 run.py web walk-demo/ecnu-study-07a-world.blend --map ECNU-Map-ODbL.zip --out web-demo
```

1. [分块导出](walk/export.py)将可见面转成三角形，用毫米精度合并重复顶点，保留分块索引、颜色与材质类别。[植被导出](walk/trees.py)单独记录树形原型与实例变换。
2. [碰撞网格](walkroute/blocks.mjs)将水面和实体投影到 0.1 米网格，按[地面高度](walkroute/heights.js)检查桥和楼梯。[独立复查](walkroute/checkblocks.mjs)覆盖门口、路灯、车辆、校训碑、台阶、幕墙和三处桥面。
3. [小地图](walkroute/map.py)使用朝北的米制坐标绘制 SVG。[遮蔽图](walk/shade.py)用不同半径平滑建筑和树冠的遮蔽范围。

`web-demo/web/data/` 生成 8 个文件，可和 [v1.0.0 的同名数据](https://github.com/ECNU-ICALK/ECNU-3D-Blender/tree/v1.0.0/web/data)对照。该目录仅涵盖上述转换结果。构建完整导览时，请保留原版的室内数据、机位、来源索引及全景等资源，按[网页构建说明](https://github.com/ECNU-ICALK/ECNU-3D-Blender/blob/v1.0.0/web/README.md)操作。中间网格留在 `web-demo/walk/`，路线检查结果在 `web-demo/walkroute/`。

## 复核

生成时会重新打开 04 和 05，逐帧比较步行曲线，抽查各镜头可见网格、灯光和布景切换。只读复核已有工程可使用下列命令。

```sh
python3 run.py check walk-demo/ecnu-04-gate-walk.blend --from 04
python3 run.py check walk-demo/ecnu-05-three-part-tour.blend --from 05
```

归档测试使用 Blender 4.5.17 和 Node.js 24。15 个镜头通过，沿线 21,494 个采样位置均通过碰撞检查。输出的 4 个二进制文件解压后和 SVG 均与 v1.0.0 逐字节相同，3 份 JSON 解析后的数值和字段一致。不同运行环境的浮点舍入和压缩字节可能有差异。

[ECNU-ICALK 项目贡献者](https://github.com/ECNU-ICALK/ECNU-3D-Blender) · 原创代码 MIT · 原创模型与渲染 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。地图及衍生数据 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，适用 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)。工程内天空由 [Poly Haven](https://polyhaven.com/a/kloofendal_38d_partly_cloudy_puresky) 提供，CC0。
