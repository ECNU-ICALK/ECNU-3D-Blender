# 差一个孔 · 计算机发展史

**[观看短片](https://ecnu-icalk.github.io/ECNU-3D-Blender/computing/)**　·　[下载 1080p](https://github.com/ECNU-ICALK/ECNU-3D-Blender/releases/download/computing-2026-12-15/ECNU-Computing.mp4)　·　[720p 小文件](https://github.com/ECNU-ICALK/ECNU-3D-Blender/releases/download/computing-2026-12-15/ECNU-Computing-Share.mp4)　·　[史料与校注](facts.md)　·　[全部素材](https://github.com/ECNU-ICALK/ECNU-3D-Blender/releases/tag/computing-2026-12-15)

从 1 加到 10，机器为什么算出了 66？跟着一条纸带，从算盘走到大模型，中途探访华东师大的数学馆造机组。4 分 54 秒，普通话旁白，中文字幕。

[![点击播放《差一个孔》](../docs/computing/ECNU-Computing.jpg)](https://ecnu-icalk.github.io/ECNU-3D-Blender/computing/)

## 课堂上可以这样用

- **看校史**　从[数学馆三楼](https://ecnu-icalk.github.io/ECNU-3D-Blender/computing/?chapter=5)看两支造机队伍如何分工，再到[纸带调试](https://ecnu-icalk.github.io/ECNU-3D-Blender/computing/?chapter=6)。工作人员肉眼找错孔的经历有史料记载，算例为教学创作。
- **动手试一次**　在观影页下方展开“试着改一个孔”。切换最右一位，观察字符、循环上限和求和结果。可以先让学生预测哪一行程序会变。
- **拆看设备**　[下载 Blender 学习工程](https://github.com/ECNU-ICALK/ECNU-3D-Blender/releases/download/computing-2026-12-15/ECNU-Computing-Study.blend)。用 Blender 4.5 LTS 打开，从场景列表切换七组静态模型。附[操作与重建说明](learn3d/)。
- **离线放映**　将发布页中的 HTML、同名 JPG 和任一 MP4 放入同一个文件夹。两种清晰度均有九个章节与画内字幕，另附 [SRT](ECNU-Computing.srt) 便于剪辑。

## 重建动画

成片用 Three.js 和 Canvas 渲染。Blender 学习工程从相同的三维模型导出，单独布光。完整动画、音效与相机运动保留在[源码包](https://github.com/ECNU-ICALK/ECNU-3D-Blender/releases/download/computing-2026-12-15/ECNU-Computing-Source.zip)中。校园另用本项目的 [ECNU-Bell.html](https://github.com/ECNU-ICALK/ECNU-3D-Blender/releases/download/v3.0.0/ECNU-Bell.html) 场景。

准备 Node.js 22 以上、Chrome、Python 3.11 以上与 NumPy 2、带 libx264 的 FFmpeg，预留约 10 GB。非 macOS 环境请将环境变量 `CHROME` 设为 Chrome 可执行文件路径。FFmpeg 可加入 PATH 或用 `FF` 指定。下列命令在 `computing/` 下运行。

```sh
npm ci
npm run preview                 # 六张预览帧，无需校园文件
```

将下载好的 ECNU-Bell.html 放在 `campus-src/`，继续执行以下命令。

```sh
npm run campus                  # 校园、造机组与展会的三维镜头
python3 cuts.py                 # 生成镜头表、字幕和章节
npm run render                  # 按 24 fps 渲染 7062 帧
python3 score.py                # 48 kHz 立体声原创配乐
python3 mix.py                  # 混合旁白、配乐和程序合成的拟音
python3 encode.py               # 两版 MP4 写入 release/
```

| 想修改的部分 | 入口 |
| --- | --- |
| 旁白、时长和字幕 | [script.py](script.py)、[scan.py](scan.py)、[cuts.py](cuts.py)。已附 44 段普通话音频。换录后保持文件名，先执行 `python3 scan.py`。若新语音更长，在 cuts.py 中调整时长，并同步配乐和网页章节。 |
| 算盘、纸带、齿轮 | [paper.js](paper.js)、[brass.js](brass.js) |
| 机柜、芯片、个人电脑 | [hardware.js](hardware.js)、[silicon.js](silicon.js)、[retro.js](retro.js) |
| 校园镜头与地球 | [校园拍摄说明](campus-src/)、[world.js](world.js) |
| 画面编排、字幕和解题动画 | [studio.js](studio.js)、[overlay.js](overlay.js)、[titles.js](titles.js)、[观影页](../docs/computing/index.html) |

渲染器会保留已输出的帧。修改后可用 `node render.cjs carry,hole retake` 单独重拍，再把新帧放回 `frames/`。不同的显卡、字体与浏览器可能影响画面。

## 署名

独立学习作品。人物采用虚构群像，设备结构和历史场景为示意。1972 年和 1979 年校园外景共用 1975 年模型图层。原始参考照片未收入下载包。

ECNU-ICALK 项目贡献者。原创代码按 [MIT](../LICENSES/MIT.txt) 授权，原创模型和渲染按 [CC BY 4.0](../LICENSES/CC-BY-4.0.txt) 授权。普通话由 Microsoft Edge TTS 云希合成，未模仿历史人物声线。地球陆地轮廓来自 [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/)，光点与线路为示意。地图 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，天空来自 Poly Haven。第三方素材遵循各自条款，详见[校园工程署名](https://github.com/ECNU-ICALK/ECNU-3D-Blender/blob/main/lesson/docs/CREDITS.md)。
