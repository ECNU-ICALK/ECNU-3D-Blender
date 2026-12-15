# 从数学馆到理科大楼

**[观看短片](https://ecnu-icalk.github.io/ECNU-3D-Blender/csfilm/)**　·　[下载 1080p](https://github.com/ECNU-ICALK/ECNU-3D-Blender/releases/download/ecnu-cs-2026-12-15/ECNU-CS.mp4)　·　[下载 720p](https://github.com/ECNU-ICALK/ECNU-3D-Blender/releases/download/ecnu-cs-2026-12-15/ECNU-CS-Share.mp4)　·　[师生回忆与史料](facts.md)　·　[所有文件](https://github.com/ECNU-ICALK/ECNU-3D-Blender/releases/tag/ecnu-cs-2026-12-15)

谁会半夜去敲老师的宿舍门？从物理楼四楼的机房说起，沿着丽娃河，认识几代华东师大计算机人。全长 3 分 19.5 秒，普通话旁白，中文字幕。

[![从数学馆到理科大楼，点击观看影片](../docs/csfilm/ECNU-CS.jpg)](https://ecnu-icalk.github.io/ECNU-3D-Blender/csfilm/)

| 想看哪一段 | 片中地点与人物 |
| --- | --- |
| [00:19　从学生到组长](https://ecnu-icalk.github.io/ECNU-3D-Blender/csfilm/?chapter=2) | 刘淦澄从计算机制造班到数学馆三楼。何积丰也参与过这里的造机工作。 |
| [00:55　展台和机房](https://ecnu-icalk.github.io/ECNU-3D-Blender/csfilm/?chapter=3) | 陶增乐的团队参与研制 DJS-130，黄丽萍在北京故宫展览会现场解题。 |
| [01:18　建系与教学](https://ecnu-icalk.github.io/ECNU-3D-Blender/csfilm/?chapter=4) | 从纸带到汉字文件管理系统，再翻开三代老师编写的《离散数学》。 |
| [01:45　同学的记忆](https://ecnu-icalk.github.io/ECNU-3D-Blender/csfilm/?chapter=5) | 校门口的星期五清晨，毕业二十年后重回[计算机楼 115 教室](https://ecnu-icalk.github.io/ECNU-3D-Blender/csfilm/?spot=115)。 |
| [02:13　今天的学院](https://ecnu-icalk.github.io/ECNU-3D-Blender/csfilm/?chapter=6) | 走进理科大楼，看实验教学、具身场景重建、双臂机器人和教育大模型。 |

## 使用素材

- **放映**　从发布页下载 HTML、JPG 和任一版 MP4，放到同一个文件夹。打开 HTML 可按章节或地点播放。另有 [SRT](ECNU-CS.srt) 供剪辑使用。
- **学习三维建模**　用 Blender 4.5 LTS 打开[八个静态场景](https://github.com/ECNU-ICALK/ECNU-3D-Blender/releases/download/ecnu-cs-2026-12-15/ECNU-CS-Study.blend)，每场有影片镜位和全景两台相机。见[分场练习与导出步骤](learn3d/)。
- **调整动画**　[源码包](https://github.com/ECNU-ICALK/ECNU-3D-Blender/releases/download/ecnu-cs-2026-12-15/ECNU-CS-Source.zip)含三维模块、镜头表、中文旁白、配乐及观影页。校园镜头另需本项目的 [ECNU-Bell.html 校园场景](https://github.com/ECNU-ICALK/ECNU-3D-Blender/releases/download/v3.0.0/ECNU-Bell.html)。

## 重建影片

成片用 Three.js、Canvas 和 FFmpeg 制作。Blender 工程从同一批三维模型导出并重新布光，动画和声音在源码中。建议准备 Node.js 22 以上、Chrome、Python 3.11 以上、NumPy 2、带 libx264 的 FFmpeg 及 10 GB 空间。非 macOS 系统请把环境变量 `CHROME` 设为浏览器路径。FFmpeg 可加入 PATH 或用 `FF` 指定。

从源码目录 `csfilm/` 运行。预览不需要校园文件。

```sh
npm ci
npm run preview
```

下载 ECNU-Bell.html 至当前目录，设置环境变量 `STUDIO` 为文件绝对路径。以下为 macOS 和 Linux 示例。

```sh
export STUDIO="$PWD/ECNU-Bell.html"
npm run campus
python3 cuts.py
npm run render
python3 score.py
python3 mix.py
python3 encode.py
```

| 文件 | 用途 |
| --- | --- |
| [script.py](script.py)、[scan.py](scan.py)、[cuts.py](cuts.py) | 已附 32 段配音。换录后先用 scan.py 分析停顿，再用 cuts.py 生成字幕、镜头表和章节。 |
| [shoot](shoot/)、[campus-src](campus-src/) | 分别生成九组新校园镜头和九组沿用镜位。两者均从同一份三维校园场景渲染。 |
| [memories.js](memories.js)、[printer.js](printer.js)、[bench.js](bench.js) | 宿舍门、机房、书本、115 教室、打印机与实验箱。 |
| [studio.js](studio.js)、[overlay.js](overlay.js)、[titles.js](titles.js) | 整合镜头，添加画面说明和字幕。 |
| [score.py](score.py)、[mix.py](mix.py)、[encode.py](encode.py) | 合成原创配乐与拟音，按 24 fps 输出两种分辨率到 release/。 |

修改镜头后可用 `node render.cjs lecture,edu retake` 单独拍摄，再将新帧放回 frames/。调整片长时，还需同步配乐和[观影页](../docs/csfilm/index.html)中的时间点。

## 署名

独立三维校史演绎。人物为虚构群像，历史建筑和陈设采用近似模型，详细说明见[史料索引](facts.md)。未收录实拍原图。

ECNU-ICALK 项目贡献者。原创代码 [MIT](../LICENSES/MIT.txt)，原创模型与渲染 [CC BY 4.0](../LICENSES/CC-BY-4.0.txt)。配音由 Microsoft Edge TTS 云希合成。地图 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，天空来自 Poly Haven。其余素材遵循各自许可，见[完整署名](https://github.com/ECNU-ICALK/ECNU-3D-Blender/blob/main/lesson/docs/CREDITS.md)。
