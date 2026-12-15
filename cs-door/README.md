# 那扇门 · 一页笔记

[观看 02:13 成片](https://ecnu-icalk.github.io/ECNU-3D-Blender/cs-door/) · [从导师一栏看起](https://ecnu-icalk.github.io/ECNU-3D-Blender/cs-door/?spot=mentors) · [史料手记](facts.md) · [下载影片、字幕与源码](https://github.com/ECNU-ICALK/ECNU-3D-Blender/releases/tag/ecnu-cs-door-2026-12-15)

深夜的敲门声来自应吉康老师的回忆。另一段师生往事藏在两份相隔九年的公开记录里。一个学生的名字，后来与自己的老师并列写在了导师栏。

## 镜头怎样接起来

| 时间 | 可以从哪里改 |
| --- | --- |
| 00:00、01:56 | [memories.js](memories.js) 的 door 函数共用门和室内灯光。[mix.py](mix.py) 的 foley 让同一组敲门声在结尾重现。 |
| 01:15 | [memories.js](memories.js) 的 notes 和 books 用程序绘制老师们的手稿和《离散数学》书封。 |
| 01:33 | [desk.js](desk.js) 的 note 把三个研究问题写进一页笔记。纸张、装订环、铅笔和纸签在三维空间中分别建模。 |
| 01:42 | [desk.js](desk.js) 的 record 根据两份公开记录排版。两个镜头共享机位运动，顺着红线从导师栏移到学生栏。 |

新镜头由 Three.js 建模与渲染。[第 26 版的 Blender 静态模型库](https://github.com/ECNU-ICALK/ECNU-3D-Blender/releases/download/ecnu-cs-short-2026-12-15/ECNU-CS-Short-Study.blend)可用于拆看本片沿用的模拟计算机、纸带阅读器和汉字终端。新笔记与资料卡的可编辑文件为 desk.js。

## 本地复建

使用 Node.js 22、Chrome、Python 3.11 或以上、NumPy 2 与支持 libx264 的 FFmpeg。通过 CHROME 和 FF 指定可执行文件路径。排版使用 macOS 的宋体、楷体和苹方。首次重建下载约 71 MB 的既有校园模型。请预留约 5 GB 工作空间。

```sh
npm ci
python3 -m pip install 'numpy>=2,<3'
npm run base
npm run campus
python3 scan.py
python3 cuts.py
npm run render
python3 score.py
python3 mix.py
python3 encode.py
python3 verify.py
```

只想看笔记镜头，执行 `npm ci` 和 `npm run preview` 即可。影片用 [script.py](script.py) 与 voice 目录的分句配音，按 [cuts.py](cuts.py) 切成 24 个镜头、8 章。改词后请替换对应编号的 MP3 并重新扫描停顿。重渲时使用空的帧目录，避免复用旧帧。成片保存在 release 目录。离线时可在播放器内选择本地 MP4。

[制作署名](https://github.com/ECNU-ICALK/ECNU-3D-Blender/blob/main/lesson/docs/CREDITS.md) · 原创代码 MIT，原创模型与渲染 CC BY 4.0。地图 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)。旁白采用 Microsoft Edge 语音合成，配音及第三方素材按各自适用条款使用。
