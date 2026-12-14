# 走进中北 · Blender 镜头练习

用 Blender 4.5 LTS 打开 `ECNU-Zhongbei.blend`，鼠标停在三维视图内按空格播放。输入帧号跳到指定镜头，按 F12 渲染当前帧。主场景默认从 81 帧开始，24 帧/秒。实体预览简化了光照和植物，最终画面以 Cycles 渲染为准。

## 从室内小图开始

将下载的 `ECNU-Zhongbei.blend` 和 [tour.py](tour.py) 放到同一个目录，在该目录打开终端。下例用 Blender 自带的 Python 执行，无需安装 Python 包。若系统找不到 `blender` 命令，请用本机 Blender 可执行文件的路径替换它。

列出所有场景和镜头起始帧。

```sh
blender -b ECNU-Zhongbei.blend --python-exit-code 1 -P tour.py -- list
```

先渲染一张 B112 的正向静帧，再渲染 B504 的 360° 全景。两张图会写到当前目录的 `renders/`，重新运行相同命令会更新同名图片。脚本在内存中调整镜头，不会保存或改写工程。

```sh
blender -b ECNU-Zhongbei.blend --python-exit-code 1 -P tour.py -- still --scene 03 --frame 18 --width 768 --samples 8
blender -b ECNU-Zhongbei.blend --python-exit-code 1 -P tour.py -- panorama --scene 02 --frame 15 --width 1024 --samples 8
```

## 观察人车动画

主场景 00 有 16 个镜头。在第 842 帧看中山北路上的模拟 67 路公交车，在第 1330 帧看华夏路上的骑车人。展开「18  校园日常」集合，可分别找到公交、骑行、步行和慢跑对象。选中车架或人物关节，在曲线编辑器中观察位置与旋转随帧号的变化。

## 沿步行路线选择任意一帧

用下面的命令看正门。把 `849` 改为 `3592` 可移到丽虹桥，再改为 `5611` 可到理科大楼入口。室外有大量植被和周边建筑，需要比室内独立场景更多的内存与时间。

```sh
blender -b ECNU-Zhongbei.blend --python-exit-code 1 -P tour.py -- panorama --scene 00 --frame 849 --width 2048 --samples 12
```

| 场景 | 可选帧 | 适合观察 |
| --- | --- | --- |
| 00 | 81–800 | 校园地标 |
| 00 | 801–848 | 中山北路公交 |
| 00 | 849–5611 | 从正门连续步行至理科大楼 |
| 00 | 5612–6187 | 双塔与学院设施 |
| 01 | 1–4842 | 原有地标镜头和从第 80 帧开始的步行路径 |
| 02 | 15–17 | 理科大楼 B504 会议室 |
| 03 | 18–20 | 理科大楼 B112 会议室 |
| 04 | 40–41 | 场景重建平台 |
| 05 | 42–43 | 双臂工作台、实验中心展示墙 |
| 06 | 24–25 | 另一栋建筑里的计算机楼 115 教室 |

脚本先调用 `scene.frame_set()` 切换时间轴，再从依赖图读取求值后的相机姿态。`still` 保持当前画幅。`panorama` 在同一位置新建球面相机，保留水平朝向并调平地平线，输出宽高比 2∶1 的等距柱状 PNG。把图片交给支持该投影的全景查看器即可环视。垂直俯视镜头没有稳定的水平朝向，建议换用其他机位。

默认用 CPU 渲染，`--width` 指定偶数宽度，`--samples` 控制最大采样数，`--out` 指定输出目录。已在 Blender 偏好设置中启用 Cycles 计算设备时，可追加 `--device GPU`。主场景第 849–5611 帧对应场景 01 的第 80–4842 帧，两条相机路径的帧号相差 769。人车动画按主场景的帧号编排。

## 修改模型与查阅来源

[botany.py](botany.py) 演示如何在 v1.0 工程中调整七种乔木的叶形、叶脉和冠幅。v1.1.0 已应用这些修改，无需再次运行。

场景 00 和 01 共享校园模型。可在场景 02–05 编辑各室内布景，主场景通过集合实例引用它们。室内视点依据公开照片独立搭建，镜头顺序不代表实际楼内通道。计算机科学与技术学院位于理科大楼。

工程的文本编辑器内保留说明和参考链接。地图 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，[ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)。[天空环境](https://polyhaven.com/a/kloofendal_38d_partly_cloudy_puresky)来自 Poly Haven，Greg Zaal 和 Jarod Guest，CC0。照片和标识的权利归原权利人。
