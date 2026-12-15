# 用 Blender 生成校园部件

在本目录运行。以下示例用 Blender 4.5 LTS 自带的 Python，不需要插件、照片或外部字体。将 `blender` 换成你的 Blender 可执行文件即可。每次指定一个新文件名，脚本不会覆盖已有文件。

```sh
blender -b --factory-startup --python-exit-code 1 -P demo.py -- chair chair.blend
```

打开生成的工程，按 F12 渲染。将命令末尾的 `chair chair.blend` 换成下表中的其他参数，即可学习不同部件的做法。

| 参数 | 从这里读代码 | 可以改什么 |
| --- | --- | --- |
| `chair chair.blend` | [chair504.py](chair504.py) 的 `build_chair` | 调整 B504 会议椅的腰托曲线、滚轮和包边 |
| `room room.blend` | [desks.py](desks.py) 的 `build_desks` | 修改工位、书柜、设备等 7 组原型 |
| `street street.blend` | [street.py](street.py) 的 `build_street` | 查看车轮的旋转截面、辐条、长椅和绿植 |
| `stairs stairs.blend` | [bstairs.py](bstairs.py) 的 `build_stairs` | 分别调整台阶、玻璃门幕墙、钢梁与雨篷 |

各模块以米为单位生成局部网格，[demo.py](demo.py) 负责摆放、相机和灯光。房间陈设用于展示建模方法，尺寸与位置为估算。入口示例中的灰色托台是可删除的展示支架。

## 用初版校园重建树木

将早期工程 `ecnu-01-campus.blend` 放在本目录，或在命令中写入它的路径。

```sh
blender -b ecnu-01-campus.blend --disable-autoexec --python-exit-code 1 -P demo.py -- forest forest.blend
```

[forest.py](forest.py) 的 `upgrade_forest` 保留原有种植点，用固定随机种子生成树形。修改 `_LAMINA` 可改变叶片轮廓，`_wire_variants` 控制不同树形的分配。视口使用简化树冠，渲染时换成细枝和叶片。此例按 7 个树种设置参数，在初版校园上生成 22 个乔木原型。

原创代码采用 MIT，原创模型与渲染采用 CC BY 4.0。校园底图与天空素材沿用原工程署名和许可。
