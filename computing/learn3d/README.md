# 差一个孔 · Blender 学习工程

用 Blender 4.5 LTS 打开 `ECNU-Computing-Study.blend`。程序纹理已经打包，可以离线浏览。

从窗口右上角的场景列表切换设备。按数字键盘 `0` 进入或离开相机视图，按 `Z` 选择材质预览，按 `F12` 渲染。每个场景都保留了影片镜位和观察全景两台相机。在大纲视图中选中另一台相机，按 `Ctrl + 数字键盘 0` 切换。

| 场景 | 建议先看 |
| --- | --- |
| 01 算盘 | 梁、档、上珠和下珠。选择一颗算珠，沿档杆移动 |
| 02 十进制进位 | 数字轮从 0009 进到 0010 后的状态 |
| 03 分析机概念模型 | 机架、传动轴和黄铜齿轮的装配 |
| 04 纸带阅读器 | 切到材质预览，观察纸带透孔和读头 |
| 05 电子管阵列 | 玻璃管壳、灯丝、栅极和底座 |
| 06 微处理器 | 封装、金属盖板和双列引脚 |
| 07 个人电脑 | 机箱、曲面显示器和键盘，部分零件按材质合并 |

这些静态教学模型取自影片中的三维场景，外形与比例为示意。分析机表现设计构想。工程使用独立的柔光灯，未保留影片的动画、镜头特效与合成。

## 从源码重建

保留本目录和上一级的影片源码。安装 Node.js 22 或更新版本、Chrome 与 Blender 4.5。进入本目录运行以下命令。若上级项目已有对应依赖，可以跳过安装。macOS 默认使用应用程序目录中的 Chrome，其他环境可用 `CHROME` 指定可执行文件。

```sh
npm install --no-save --package-lock=false three@0.187.0 esbuild@0.28.2 playwright-core@1.66.0
node export.cjs
blender --background --factory-startup --python-exit-code 1 --python build.py
blender --background ECNU-Computing-Study.blend --python-exit-code 1 --python check.py -- --preview
```

`snapshot.js` 固定各镜头的时间，`export.cjs` 在本机浏览器中生成七个 GLB 文件。`build.py` 将它们装配成一个压缩工程。`check.py` 检查场景、相机、外部依赖和打包纹理，加上 `--preview` 会将七张低分辨率试渲染保存到 `build/`。

作者 [ECNU-ICALK](https://github.com/ECNU-ICALK/ECNU-3D-Blender)。原创代码按 MIT 授权，原创模型及渲染按 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 授权。
