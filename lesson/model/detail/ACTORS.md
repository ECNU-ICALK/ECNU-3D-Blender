# 同学，这边！｜Blender 人物研究

在 Blender 4.5 LTS 打开场景「07 · 同学，这边！｜人物研究」，小键盘 0 查看相机，F12 渲染。第 1 至 4 帧依次展示两代同学、共青场舞伴、迎新志愿者和新生。人物固定在片中一个瞬间，切换帧只改变观察机位。

- 1982 年共青场的两位领舞取自 84 秒短片的第 31.70 秒。2026 年校门迎新取自第 77.65 秒，包括两名学生、背包和拉杆箱。两组人物在展台上重新定向，组内各自的站位与姿势保持不变。
- 大纲视图中选择带「整体」的空物体可移动一个人或行李箱。衣物、头发、眼睛等部件可以单独编辑。材质节点读取点域颜色属性「人物原色」，胸牌文字是独立曲线。
- 师生造型、动作和服装均为艺术创作。摄影棚与灯光专为检视模型设计。人物为静态网格，不带骨骼动画。口型和舞步在交互网页中播放。

## 重新生成独立工程

安装网页源码的 Node.js 依赖，切换到这份说明所在目录。将下方的路径替换为含 `package.json` 和 `src` 的源码根目录。已有 `actors.bin.gz` 时可以跳过第一条命令。

```sh
node export_actors.mjs /path/to/lesson actors.bin.gz
blender -b --factory-startup --python-exit-code 1 -P verify_actors.py -- actors.bin.gz new-study
```

第二条命令从空白工程建立、保存并重新打开 `new-study/ECNU-Characters.blend`。请使用新的输出目录。脚本检查 62 个角色或道具网格、顶点颜色、自定义法线和四个相机标记。

## 添加到现有工程

在 Blender 的 Python 环境执行下列代码。它会新增一个场景，保留原场景和当前窗口，保存时可另选文件名。

```python
from pathlib import Path
import sys

folder = Path('/path/to/this/folder')
sys.path.insert(0, str(folder))
from add_actors import add_actors
study = add_actors(folder / 'actors.bin.gz')
```

导出程序调用网页里的 `createHand` 和 `createDance`，保存人物姿势及部件变换。导入时焊接道具上完全相同的顶点，保留硬边和配色接缝，剔除面积近零的面。最终人物与随身物品含 141,980 个顶点和 267,337 个三角面，另有布光、台座与字样。数据包只包含模型信息，无参考照片。
