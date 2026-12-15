# 从数学馆到理科大楼 · Blender 学习工程

在 Blender 4.5 LTS 打开 `ECNU-CS-Study.blend`。13 个静态场景、26 台相机和材质贴图均在文件内。各景的灯光针对 Cycles 重新布置，动画在[影片源码](../)中。

## 从相机看进场景

在界面右上方切换场景，数字键盘 `0` 进出相机视图，按 `Z` 选材质预览，按 `F12` 渲染。每景都有“观察全景”和“影片镜位”两台相机。在大纲视图选中相机，将鼠标移回三维视口，按 `Ctrl + 数字键盘 0` 切换。场景的自定义属性里有学习提示。

| 场景 | 可以试着做的练习 |
| --- | --- |
| 01 实验箱、02 针式打印机 | 从运算器的八盏灯读出 00110111，观察连续纸上点阵怎样组成汉字。 |
| 03 教材与笔记、04 夜间机房 | 对照教材和笔记里的图，调整机房台灯与设备边缘的冷暖对比。 |
| 05 校车座椅、06 计算机楼 115 教室 | 沿耳机线检查管状网格，按排和座号查找课桌椅。 |
| 07 深夜敲门、08 汉字关系数据库 | 转动门轴组看光线怎样进入走廊，切到数据库场景查看汉字显示。 |
| 09 淮海路、10 虹桥机场 | 沿老式座机的螺旋线找到听筒，在航站楼切换相机看跨年时钟和滑行中的客机。 |
| 11 轨交十七号线 | 分别隐藏列车和站台，观察车窗、灯带、轨道及顶棚。 |
| 12 餐桌上的训练、13 达卡赛场 | 找到耳机与共享白板，在赛场搜索“通过”，把每个气球与屏幕上的解题记录配对。 |

计算机楼 115 教室表现校友重聚，今天的计算机学院在理科大楼。设备、图文、场地、机型和颜色按故事需要设计，采用各自的美术尺度。82000 是当年上海市的咨询热线。咨询桌上的座机和跨年钟是叙事道具。详见[史料索引](../facts.md)。

## 从源码重建

保留上一级的 `kit.js`、`bench.js`、`printer.js`、`memories.js`、`chronicle.js`、`millenium.js`、`metro.js` 和 `contest.js`。准备 Node.js 22 以上、Chrome、Blender 4.5 LTS 和中文字体。若 Chrome 在 macOS 默认目录以外，设置环境变量 `CHROME` 指向其可执行文件。确保终端能运行 `blender`。

在本目录执行下列命令。第二条导出 13 个 GLB，第三条会覆盖同名工程，运行前请另存编辑成果。最后一条重新打开工程检查贴图与相机，在 `build/` 为每景生成两张试渲图。

```sh
npm install --no-save --package-lock=false three@0.187.0 esbuild@0.28.2 playwright-core@1.66.0
node export.cjs
blender --background --factory-startup --python-exit-code 1 --python build.py
blender --background ECNU-CS-Study.blend --python-exit-code 1 --python check.py -- --preview
```

在 `snapshot.js` 的 `shots` 中修改取样时刻。每项依次指定场景函数、0 至 1 的镜头进度和时长秒数。只改一个场景时，例如执行 `node export.cjs airport`，其余已有 GLB 可继续使用。导出保留网格和纹理，省略动画、光晕精灵及网页后期特效。字体与显卡会影响渲染效果。

[ECNU-ICALK](https://github.com/ECNU-ICALK/ECNU-3D-Blender) 原创代码采用 MIT，原创模型和渲染采用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。
