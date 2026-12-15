# 从数学馆到理科大楼 · 学科史增订版

**[观看影片](https://ecnu-icalk.github.io/ECNU-3D-Blender/csfilm/)**　·　[下载 1080p][hd]　·　[下载 720p][mobile]　·　[Blender 学习工程][study]　·　[源码包][zip]　·　[史料索引](facts.md)

谁会半夜去敲老师的宿舍门？从物理楼四楼的机房说起，认识几代华东师大计算机人。1958 至 2026 年，4 分 47 秒，13 章，普通话旁白，中文字幕。

[![华东师大计算机学科纪事，点击播放](../docs/csfilm/ECNU-CS.jpg)](https://ecnu-icalk.github.io/ECNU-3D-Blender/csfilm/)

| 片中故事 | 从这里看 |
| --- | --- |
| 老师和学生一起造计算机 | [00:19　制造班与数学馆](https://ecnu-icalk.github.io/ECNU-3D-Blender/csfilm/?chapter=2) |
| 屏幕亮起“华东师范大学”六个字 | [01:18　从建系到汉字数据库](https://ecnu-icalk.github.io/ECNU-3D-Blender/csfilm/?chapter=4) |
| 淮海路的咨询摊，虹桥机场的跨年钟 | [02:00　黄国兴参与上海跨年准备](https://ecnu-icalk.github.io/ECNU-3D-Blender/csfilm/?chapter=5) |
| 何积丰从造机组走向软件研究 | [02:15　软件学院与上海地铁](https://ecnu-icalk.github.io/ECNU-3D-Blender/csfilm/?chapter=6) |
| 校车上的一副耳机，毕业二十年的重聚 | [02:40　中北与闵行](https://ecnu-icalk.github.io/ECNU-3D-Blender/csfilm/?chapter=7) · [03:07　计算机楼 115](https://ecnu-icalk.github.io/ECNU-3D-Blender/csfilm/?spot=115) |
| 三地集训、两届总决赛和达卡的四道题 | [03:22　校队的故事](https://ecnu-icalk.github.io/ECNU-3D-Blender/csfilm/?chapter=9) |
| 计算机学院今天在哪里 | [03:52　理科大楼与实验教学](https://ecnu-icalk.github.io/ECNU-3D-Blender/csfilm/?chapter=11) |

补充阅读见[镜头之外的学科史](https://ecnu-icalk.github.io/ECNU-3D-Blender/csfilm/#history)。[原版短片及素材](https://github.com/ECNU-ICALK/ECNU-3D-Blender/releases/tag/ecnu-cs-2026-12-15)保留。

## 放映与学习

- [本版发布页][all]提供影片、网页、封面、配乐、字幕、Blender、史料、源码和校验清单。离线观看时，把 HTML、JPG 与任一版 MP4 放入同一文件夹。
- 用 Blender 4.5 LTS 打开[学习工程][study]，可查看 13 个静态场景和 26 台相机。详见[分场练习](learn3d/)。动画、运镜、旁白和音效在[源码包][zip]中。
- 只想改一个镜头，可在 `csfilm/` 目录运行 `npm ci` 和 `npm run preview`。这一组预览无需下载校园模型。运行 `node render.cjs airport,solved test 960 0.2,0.8` 可单独试渲跨年和比赛。

## 复现整片

使用 Node.js 22 以上、Chrome、中文字体、Python 3.11 以上、NumPy 2 和带 libx264 的 FFmpeg。建议预留 10 GB。可用环境变量 `CHROME`、`FF` 指定可执行文件。第一次生成校园镜头时，`npm run base` 会从 v3.0.0 下载并校验[校园底模](https://github.com/ECNU-ICALK/ECNU-3D-Blender/releases/download/v3.0.0/ECNU-Bell.html)，已有同版文件可复用。

从 `csfilm/` 目录运行以下命令。

```sh
npm ci
python3 -m pip install 'numpy>=2,<3'
npm run base
npm run campus
python3 cuts.py
npm run render
python3 score.py --cuts shots.json
python3 mix.py
python3 encode.py
python3 verify.py
```

两个 MP4 在 `release/`。将 `../docs/csfilm/` 的网页和封面一并复制到该目录，网页改名为 `ECNU-CS.html`，可用 `node check.cjs release/ECNU-CS.html` 检查播放和章节定位。

| 修改目标 | 相关文件 |
| --- | --- |
| 校园镜头 | [shoot](shoot/) 与 [campus-src](campus-src/) 从同一份三维校园模型生成 19 组底片。 |
| 历史设备与街景 | [chronicle.js](chronicle.js)、[millenium.js](millenium.js)、[metro.js](metro.js)、[contest.js](contest.js) |
| 旁白与剪辑 | [script.py](script.py) 和 `voice/` 的 44 段配音。换录后运行 [scan.py](scan.py) 分析停顿，[cuts.py](cuts.py) 生成 46 段镜头、字幕与章节。 |
| 声画合成 | [studio.js](studio.js)、[overlay.js](overlay.js)、[score.py](score.py)、[mix.py](mix.py) 与 [encode.py](encode.py) |

渲染器会复用已有帧。修改镜头后请另选输出目录，或先移走受影响的旧帧。修改片长后需同步音效、[网页定位](../docs/csfilm/index.html)及固定时长检查。

## 署名

独立制作的校史短片。史实来源见[校史索引](facts.md)。画中人物为虚构群像，设备、室内陈设及部分年代建筑为近似重建。未收录原始照片。

ECNU-ICALK 项目贡献者。原创代码采用 [MIT](../LICENSES/MIT.txt)，原创模型和渲染采用 [CC BY 4.0](../LICENSES/CC-BY-4.0.txt)。配音由 Microsoft Edge TTS 云希合成。地图 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，天空来自 Poly Haven。第三方素材与服务沿用各自许可，见[完整署名](https://github.com/ECNU-ICALK/ECNU-3D-Blender/blob/main/lesson/docs/CREDITS.md)。

[hd]: https://github.com/ECNU-ICALK/ECNU-3D-Blender/releases/download/ecnu-cs-history-2026-12-15/ECNU-CS.mp4
[mobile]: https://github.com/ECNU-ICALK/ECNU-3D-Blender/releases/download/ecnu-cs-history-2026-12-15/ECNU-CS-Share.mp4
[study]: https://github.com/ECNU-ICALK/ECNU-3D-Blender/releases/download/ecnu-cs-history-2026-12-15/ECNU-CS-Study.blend
[zip]: https://github.com/ECNU-ICALK/ECNU-3D-Blender/releases/download/ecnu-cs-history-2026-12-15/ECNU-CS-Source.zip
[all]: https://github.com/ECNU-ICALK/ECNU-3D-Blender/releases/tag/ecnu-cs-history-2026-12-15
