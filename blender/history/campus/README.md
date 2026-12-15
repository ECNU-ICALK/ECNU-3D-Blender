# 01 · 从地图重建中北校园

在 Blender 4.5 LTS 后台重建室外校园、周边街区与 12 个机位。脚本从地图生成网格，只从旧工程读取已打包的天空。楼高、立面与植被有推定成分。

## 运行

把 [01 版工程](https://github.com/ECNU-ICALK/ECNU-3D-Blender/releases/download/archive-2026-12-15/ecnu-01-campus.blend) 和 [早期资料包](https://github.com/ECNU-ICALK/ECNU-3D-Blender/releases/download/archive-2026-12-15/ecnu-early-materials.zip) 放到本目录，保留下载文件名。使用与 Blender 架构一致的 Python 3.11 安装两个依赖，NumPy 使用 Blender 自带版本。

```sh
python3.11 -m pip install --target libs --no-deps shapely==2.1.2 mapbox-earcut==2.1.0
blender -b --factory-startup --python-exit-code 1 --python make.py -- --map ecnu-early-materials.zip
blender -b campus-rebuilt.blend --python-exit-code 1 --python verify.py
```

也可传入 `--map ECNU-Map-ODbL.zip` 直接读取仓库的地图包。再次构建时用 `--output second.blend` 另存。可用 `--font 字体文件.ttf` 指定有权使用的中文字体。原版匾额使用楷体。未指定字体时，略过群贤堂、思群堂、办公楼的匾额文字，校门题字保留。

打开生成的工程，在第 1 至 12 帧切换视角，第 5 帧看校门。按 F12 渲染。视窗中的树冠为轻量预览。

在 Blender 4.5.17 中使用原版字体复建，487 个网格的顶点坐标和面数与 01 版一致。27,057 个植被实例包括校内外树木、灌木和程序补植。

## 读源码

- `base.py` 处理局部米制坐标、材质与网格，`buildings.py` 和 `site.py` 生成楼宇、水系、道路。
- `trees.py`、`details.py`、`canopy.py` 生成植物、街道细节与几何节点实例。
- `imports.py` 组装 `geo/`、`map/`、`refs/` 中的运动场、桥和地标。`look.py` 与 `enhance.py` 设置采光、河面和相机。

原创代码 MIT，原创模型与渲染 CC BY 4.0。地图 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，采用 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)。天空为 [Poly Haven](https://polyhaven.com/a/kloofendal_38d_partly_cloudy_puresky) 的 CC0 资源。校门字形依据[校方标识](https://www.ecnu.edu.cn/images/logo.svg)转为网格，相关权利归原权利人。其他参考链接见各模块及早期资料包。
