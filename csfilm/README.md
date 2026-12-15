# 从数学馆到理科大楼 · 师生篇

**[观看影片](https://ecnu-icalk.github.io/ECNU-3D-Blender/csfilm/)**　·　[下载 1080p][hd]　·　[下载 720p][mobile]　·　[Blender 学习工程][study]　·　[源码包][zip]　·　[史料索引](facts.md)

当年，机房的老师能从一串小孔读出纸带上的错误。今天，实验箱里有八盏灯，你能从亮灭读出一个数吗？

从数学馆的造机组到理科大楼的实验室，跟着几代华师大计算机人，看当年的学生成为老师，又把一道道新题交给下一届。全片 4 分 34.5 秒，14 章，普通话旁白，中文字幕。

**贺樑老师团队与 EduChat**　[看片中演示 · 03:47](https://ecnu-icalk.github.io/ECNU-3D-Blender/csfilm/?spot=educhat)　·　[下载 41 秒节选](https://github.com/ECNU-ICALK/ECNU-3D-Blender/releases/download/ecnu-cs-educhat-2026-12-15/ECNU-CS-EduChat.mp4)　·　[动手点亮八盏灯](https://ecnu-icalk.github.io/ECNU-3D-Blender/csfilm/#educhat)　·　[EduChat 项目](https://github.com/ECNU-ICALK/EduChat)

[![华东师大计算机学科纪事，点击播放](../docs/csfilm/ECNU-CS.jpg)](https://ecnu-icalk.github.io/ECNU-3D-Blender/csfilm/)

| 从这里看 | 师生的故事 |
| --- | --- |
| [00:19　数学馆](https://ecnu-icalk.github.io/ECNU-3D-Blender/csfilm/?chapter=2) | 刘淦澄从制造班学生成长为造机组组长 |
| [01:18　中文上机](https://ecnu-icalk.github.io/ECNU-3D-Blender/csfilm/?chapter=4) | 让汉字印到纸上、亮在屏幕上、进入数据库 |
| [01:59　从纸带到地铁](https://ecnu-icalk.github.io/ECNU-3D-Blender/csfilm/?spot=metro) | 从纸带查错到列车控制软件的建模与验证 |
| [02:26　从餐桌到达卡](https://ecnu-icalk.github.io/ECNU-3D-Blender/csfilm/?chapter=8) | 三人分处三地备赛，两年后只有一人到场 |
| [03:12　快速磁共振成像](https://ecnu-icalk.github.io/ECNU-3D-Blender/csfilm/?spot=research) | 张桂戌和方发明从师生到共同指导学生 |
| [03:47　EduChat 会怎么问](https://ecnu-icalk.github.io/ECNU-3D-Blender/csfilm/?spot=educhat) | 贺樑老师团队参与研发教育对话大模型，片中用实验箱演示启发式教学 |

[校园记忆长版 · 4 分 47 秒](https://ecnu-icalk.github.io/ECNU-3D-Blender/csfilm/long.html)保留了跨年咨询、校车和 115 教室重聚。另可查阅[师生篇初版](https://github.com/ECNU-ICALK/ECNU-3D-Blender/releases/tag/ecnu-cs-focus-2026-12-15)、[八则补记](https://ecnu-icalk.github.io/ECNU-3D-Blender/csfilm/#history)和[最初版本](https://github.com/ECNU-ICALK/ECNU-3D-Blender/releases/tag/ecnu-cs-2026-12-15)。

## 放映与学习

- [本版发布页][all]提供影片、网页、封面、配乐、字幕、Blender、史料、源码和校验清单。离线观看时，把 HTML、JPG 与任一版 MP4 放入同一文件夹。
- 用 Blender 4.5 LTS 打开[学习工程][study]，可查看 16 个静态场景和 32 台相机。详见[分场练习](learn3d/)。动画、运镜、旁白和音效在[源码包][zip]中。
- 只想改一个镜头，可在 `csfilm/` 目录运行 `npm ci` 和 `npm run preview`。这一组预览无需下载校园模型。运行 `node render.cjs educhat,ask,hint,answer test 960 0.2,0.85` 可单独试渲 EduChat 段落。

## 复现整片

使用 Node.js 22 以上、Chrome、中文字体、Python 3.11 以上、NumPy 2 和带 libx264 的 FFmpeg。建议预留 10 GB。可用环境变量 `CHROME`、`FF` 指定可执行文件。首次生成校园镜头时，`npm run base` 会从 v3.0.0 下载并校验[校园底模](https://github.com/ECNU-ICALK/ECNU-3D-Blender/releases/download/v3.0.0/ECNU-Bell.html)，已有同版文件可复用。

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
python3 excerpt.py
```

两版全片和 41 秒节选在 `release/`。将 `../docs/csfilm/` 的 `index.html` 和 `ECNU-CS.jpg`一并复制到该目录，网页改名为 `ECNU-CS.html`，可用 `node check.cjs release/ECNU-CS.html` 检查播放和章节定位。

| 修改目标 | 相关文件 |
| --- | --- |
| 校园镜头 | [shoot](shoot/) 与 [campus-src](campus-src/) 从同一份三维校园模型生成 14 组底片。 |
| 历史设备与街景 | [chronicle.js](chronicle.js)、[imaging.js](imaging.js)、[metro.js](metro.js)、[contest.js](contest.js) |
| 八盏灯的例题 | [bench.js](bench.js) 演示运算器，[educhat.js](educhat.js) 绘制问题、提示和演算过程。网页实验可离线运行。 |
| 旁白与剪辑 | [script.py](script.py) 和 `voice/` 的 41 段配音。换录后运行 [scan.py](scan.py) 分析停顿，[cuts.py](cuts.py) 生成 43 段镜头、字幕与章节。 |
| 声画合成 | [studio.js](studio.js)、[overlay.js](overlay.js)、[score.py](score.py)、[mix.py](mix.py) 与 [encode.py](encode.py) |

渲染器会复用已有帧。修改镜头后请另选输出目录，或先移走受影响的旧帧。修改片长后需同步音效、[网页定位](../docs/csfilm/index.html)及固定时长检查。

## 署名

独立制作的校史短片。史实来源见[校史索引](facts.md)。画中人物为虚构群像，设备、室内陈设及部分年代建筑为近似重建。EduChat 的界面与对话为自编教学示例，未调用模型。未收录原始照片。

ECNU-ICALK 项目贡献者。原创代码采用 [MIT](../LICENSES/MIT.txt)，原创模型和渲染采用 [CC BY 4.0](../LICENSES/CC-BY-4.0.txt)。配音由 Microsoft Edge TTS 云希合成。地图 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，天空来自 Poly Haven。第三方素材与服务沿用各自许可，见[完整署名](https://github.com/ECNU-ICALK/ECNU-3D-Blender/blob/main/lesson/docs/CREDITS.md)。

[hd]: https://github.com/ECNU-ICALK/ECNU-3D-Blender/releases/download/ecnu-cs-educhat-2026-12-15/ECNU-CS.mp4
[mobile]: https://github.com/ECNU-ICALK/ECNU-3D-Blender/releases/download/ecnu-cs-educhat-2026-12-15/ECNU-CS-Share.mp4
[study]: https://github.com/ECNU-ICALK/ECNU-3D-Blender/releases/download/ecnu-cs-educhat-2026-12-15/ECNU-CS-Study.blend
[zip]: https://github.com/ECNU-ICALK/ECNU-3D-Blender/releases/download/ecnu-cs-educhat-2026-12-15/ECNU-CS-Source.zip
[all]: https://github.com/ECNU-ICALK/ECNU-3D-Blender/releases/tag/ecnu-cs-educhat-2026-12-15
