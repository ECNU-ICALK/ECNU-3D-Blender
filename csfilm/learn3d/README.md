# 从数学馆到理科大楼 · Blender 学习工程

用 Blender 4.5 LTS 打开 `ECNU-CS-Study.blend`。材质贴图已内嵌，无需联网或安装插件。八个场景取自影片的静态模型，灯光为 Cycles 重新布置。设备尺寸、书封、黑板文字和教室陈设均为创作示意。计算机楼 115 教室用于表现校友重聚，今天的计算机学院在理科大楼。

## 试着拆一拆

在右上角切换场景。按数字键盘 `0` 进出相机视图，按 `Z` 选择材质预览，按 `F12` 渲染。每个场景都有“观察全景”和“影片镜位”两台相机。在大纲视图选中相机，将鼠标移回三维视口，按 `Ctrl + 数字键盘 0` 切换。

| 场景 | 练习 |
| --- | --- |
| 01 实验箱、02 针式打印机 | 对照运算器的八盏灯读出 00110111，再观察连续纸上怎样用点阵组成汉字。 |
| 03 教材与笔记、04 夜间机房 | 检查书封贴图，试调台灯暖光与机柜边缘的冷光。 |
| 05 校车座椅、06 计算机楼 115 教室 | 沿耳机线检查弯曲的网格，按排和座号查找课桌椅。 |
| 07 图论课堂、08 深夜敲门 | 对照屏幕和教材上的图，选中门轴组绕竖轴转动门板。 |

## 从源码重建

保留上一级的 `bench.js`、`printer.js`、`memories.js` 和 `kit.js`。准备 Node.js 22、Chrome、Blender 4.5 LTS 和中文字体。若 Chrome 安装在 macOS 默认位置以外，请将环境变量 `CHROME` 指向可执行文件。确保能在终端运行 `blender`。

在本目录执行下列命令。第二条导出八个 GLB，第三条会覆盖同名工程，最后一条重开工程检查贴图与相机，并在 `build/` 生成八张预览。

```sh
npm install --no-save --package-lock=false three@0.187.0 esbuild@0.28.2 playwright-core@1.66.0
node export.cjs
blender --background --factory-startup --python-exit-code 1 --python build.py
blender --background ECNU-CS-Study.blend --python-exit-code 1 --python check.py -- --preview
```

可在 `snapshot.js` 修改取样时刻。导出保留可编辑网格和贴图，省略动画、发光精灵及网页特效。字体和渲染设备不同可能影响外观。

[ECNU-ICALK](https://github.com/ECNU-ICALK/ECNU-3D-Blender) 原创代码采用 MIT，原创模型与渲染采用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。
