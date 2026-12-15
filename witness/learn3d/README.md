# 丽娃河的两岸 · Blender 学习工程

用 Blender 4.5 LTS 打开 `ECNU-Witness-Study.blend`。八个场景和所有纹理均已打包，可离线查看。打开后先在第 08 景按空格播放翻页。右上角切换场景，按数字键盘 `0` 进出相机视图，按 `Z` 选择材质预览，按 `F12` 渲染。

每个场景有两台相机。在大纲视图中选中“故事镜位”，将鼠标移回三维视口，按 `Ctrl + 数字键盘 0` 切换。也可在视口菜单的“视图”下选择“摄像机”。

| 场景 | 可以动手试的内容 |
| --- | --- |
| 01 相册 | 分别隐藏两只手。观察指尖与书脊的接触位置，再切换镜位查看织物与金线。 |
| 02–04 三次合影 | 从同一个角度对照 1955 与 1990 年的门楣、发色和衣着。在今天的合影里找到前排左起第四位和穿红衣的同学。 |
| 05 泛舟诵读 | 从船舷看到船头，展开船身、座板和六位师生的集合。 |
| 06 天童样树 | 近看树皮、编号牌、软尺和带叶脉的叶片。 |
| 07 水杯 | 在大纲视图中搜索“液面”“水体”和“玻璃杯”，依次隐藏它们，观察折射的变化。 |
| 08 翻页进入群贤堂 | 检查第 0、12、24、45 帧，依次看空白页、弯起的纸张、群贤堂题签和推近的校园画面。 |

第 08 景保留 46 帧、每秒 24 帧的相机动画。选中“翻页 · 毕业照”，在网格数据属性中查看 21 个形态键。它们由纸页切线积分得到，各帧的纸张弧长相同。切换到观察全景可以看清纸页和相机的相对位置。要替换照片，可在“底片 · 群贤堂”的材质里替换图像。片中的照片取自校园三维渲染，未使用原始档案照片。

第 01 至 07 景保留静态网格、材质与相机。相册封面与片中翻开的墨绿相册共用一套模型。1955 年合影中后两排采用简化网格。网页光效与倒影改用 Cycles 灯光和材质。各场景使用本地美术尺度，不能用于测量。人物均为程序生成的虚构群像。编号、人物站位、动作、服装与布景含艺术推定，历史依据见[影片史料索引](../facts.md)。

## 从源码重建

保留仓库的 `lesson/src`、`river/boat.js` 和上一级的 `leaf.js`、`grip.js`、`kit.js`、`nature.js`、`shoot/cast.js`。使用 Node.js 22、Chrome、中文字体和 Blender 4.5 LTS 运行以下命令。若浏览器安装在 macOS 默认位置以外，设置环境变量 `CHROME` 指向可执行文件。确保终端能运行 `blender`。

```sh
# 从 witness/ 目录开始。已有正确底片时可跳过下载和校园渲染。
npm ci
npm --prefix ../lesson ci
npm run base
FRAMES=0 npm run campus -- oldhall
cd learn3d
node export.cjs
blender --background --factory-startup --python-exit-code 1 --python build.py
blender --background ECNU-Witness-Study.blend --python-exit-code 1 --python check.py -- --preview
```

`FRAMES=0` 是 macOS 与 Linux 的环境变量写法。也可运行 `npm run campus -- oldhall` 渲染这一段的所有底片。

`album.js` 绘制书封。`../leaf.js` 生成弯折的纸页，并使用 `../campus/oldhall/00000.jpg` 作为群贤堂底片。`snapshot.js` 提取模型并设置故事镜位。`export.cjs` 用本地浏览器导出 GLB。`build.py` 会覆盖同名工程，运行前请另存编辑成果。`check.py` 重新打开工程，检查纹理、相机和动画，并将 19 张试渲图保存到 `build/`。字体和显卡不同可能影响渲染外观。

[ECNU-ICALK](https://github.com/ECNU-ICALK/ECNU-3D-Blender) 原创代码采用 MIT，原创模型与渲染采用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。第三方依赖沿用各自许可。
