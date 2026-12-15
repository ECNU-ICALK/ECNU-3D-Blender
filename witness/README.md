# 丽娃河的两岸 · 合影里少了一个人

**[观看短片](https://ecnu-icalk.github.io/ECNU-3D-Blender/witness/)**　·　[下载 1080p][high]　·　[下载 720p][share]　·　[八个 Blender 场景][blend]　·　[源码包][source]　·　[全部文件][release]

毕业这天，同学递来一本相册，请我照着两张旧照，给全班拍一张毕业照。相隔三十五年，他们为什么又回到数学馆前？我翻回第一页，走进了照片。

第一人称相册重剪版，共 **4 分 58 秒**，13 章，普通话配音，中文字幕。[史料索引](facts.md)　·　[保留的第一版](https://github.com/ECNU-ICALK/ECNU-3D-Blender/releases/tag/witness-2026-12-15)

[1955 年毕业照](https://ecnu-icalk.github.io/ECNU-3D-Blender/witness/?photo=1955)　·　[1990 年重聚照](https://ecnu-icalk.github.io/ECNU-3D-Blender/witness/?photo=1990)　·　[今天的合影](https://ecnu-icalk.github.io/ECNU-3D-Blender/witness/?photo=today)

## 选择一种体验

| 想做什么 | 从这里开始 |
| --- | --- |
| 放映或剪辑 | [发布页][release]提供两种清晰度的 MP4、观影网页、海报、[字幕][srt]和[独立配乐][score]。 |
| 拆看三维模型 | 用 Blender 4.5 LTS 打开[学习工程][blend]。从同一镜位对照三次合影，再看相册、读书船、天童样树与水杯。见[分场练习](learn3d/)。 |
| 改镜头或声音 | 影片用 Three.js、Canvas 和 FFmpeg 制作。Blender 文件含七个静态场景和一段翻页动画，整片动画与声音在[源码][source]中。 |

## 先试渲六帧

在 `witness/` 目录运行。需要 Node.js 22 以上、支持 WebGL 2 的 Chrome 和中文字体。若 Chrome 装在 macOS 默认位置以外，先将环境变量 `CHROME` 指向浏览器可执行文件。

```sh
npm ci
npm run preview
```

打开 `preview/` 看天童林中调查和窗边水杯的六张图。这两段可独立渲染，无需准备校园模型。

## 重建全片

使用[同一版本的仓库源码][tree]，保留并列的 `witness/`、`lesson/` 和 `river/`。另需 Python 3.11 以上、带 libx264 和 AAC 的 FFmpeg，建议预留 10 GB。可将 FFmpeg 加入 PATH 或用 `FF` 指定可执行文件。

完成试渲后，继续在 `witness/` 运行。精简源码包已包含校园镜头依赖的代码。首次运行 `npm run base` 下载[校园底模 v3.0.0](https://github.com/ECNU-ICALK/ECNU-3D-Blender/releases/download/v3.0.0/ECNU-Bell.html)（约 71 MB）并校验 SHA-256。已有同版 `../lesson/ECNU-Bell.html` 时直接复用。若使用完整仓库且想自行编译底模，可把这一行替换为 `npm --prefix ../lesson run build`。

```sh
npm --prefix ../lesson ci
npm run base
npm run campus
```

```sh
python3 -m pip install "numpy>=2,<3" Pillow
python3 shoot/verify.py campus
python3 prepare.py
python3 scan.py
python3 cuts.py
npm run render
python3 score.py --cuts shots.json
python3 mix.py
python3 encode.py
python3 verify.py
```

输出到 `release/`，两版 MP4 均为 24 帧/秒。把 `../docs/witness/` 下的网页和封面一起复制到 `release/`，将 `index.html` 改名为 `ECNU-Witness.html` 即可离线观看。执行 `node check.cjs release/ECNU-Witness.html` 可测试播放器。校园底片和合成帧可断点续渲。修改镜头或时间轴后，请移走 `campus/`、`frames/` 中受影响的旧帧，避免复用。

| 想调整的部分 | 源码与操作 |
| --- | --- |
| 运镜和人物 | [shoot/](shoot/) 拍摄 23 段校园底片。[grip.js](grip.js)、[props.js](props.js)、[paper.js](paper.js)、[gear.js](gear.js) 制作手部与道具，[leaf.js](leaf.js) 控制相册翻页，[nature.js](nature.js) 制作林中与水杯特写。 |
| 旁白、字幕和节奏 | [script.py](script.py) 保存台词。`voice/` 的 49 段配音由 [prepare.py](prepare.py) 转为 PCM，[scan.py](scan.py) 分析停顿，[cuts.py](cuts.py) 排列 51 段镜头并生成 SRT 与章节。 |
| 合成与检查 | [studio.js](studio.js) 组合底片和前景，[overlay.js](overlay.js) 添加片名、年代与字幕。用 `node render.cjs album,invite retake 960 0.2,0.8` 抽帧，再用 `python3 sheet.py retake proof.jpg 2` 拼图检查。 |
| 音乐与拟音 | [score.py](score.py) 按镜头表生成配乐，[mix.py](mix.py) 加入配音、环境音与动作声，[encode.py](encode.py) 写入章节并编码。 |
| 导出三维场景 | `npm run study` 导出各场景所需的 GLB 至 `learn3d/build/`，接着按[学习工程说明](learn3d/)用 Blender 构建和检查。 |

按原配音重建时可跳过语音合成。自行录音时请保留原文件名，从 `prepare.py` 重新运行。若要用脚本合成新台词，先用 `uvx edge-tts --help` 缓存工具，移走对应的旧 MP3，再联网运行 `python3 script.py`。若改动时长，请同步检查 `cuts.py` 的固定帧数和观影页的章节时间。

## 史料与署名

本片由 ECNU-ICALK 项目贡献者独立制作，非校方发布。校史事件依据公开文献，拍毕业照的“我”、同一本相册里的跨年代经历和片尾同学的呼喊等情节为艺术演绎。未收录原始照片。

原创代码采用 [MIT](../LICENSES/MIT.txt)，原创模型和渲染采用 [CC BY 4.0](../LICENSES/CC-BY-4.0.txt)。配音由 Microsoft Edge TTS 晓晓、云希合成。地图 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，采用 [ODbL](https://opendatacommons.org/licenses/odbl/1-0/)。天空来自 Poly Haven（CC0）。第三方素材与服务沿用各自条款，详见[工程署名](../lesson/docs/CREDITS.md)。

[high]: https://github.com/ECNU-ICALK/ECNU-3D-Blender/releases/download/witness-album-2026-12-15/ECNU-Witness.mp4
[share]: https://github.com/ECNU-ICALK/ECNU-3D-Blender/releases/download/witness-album-2026-12-15/ECNU-Witness-Share.mp4
[blend]: https://github.com/ECNU-ICALK/ECNU-3D-Blender/releases/download/witness-album-2026-12-15/ECNU-Witness-Study.blend
[source]: https://github.com/ECNU-ICALK/ECNU-3D-Blender/releases/download/witness-album-2026-12-15/ECNU-Witness-Source.zip
[score]: https://github.com/ECNU-ICALK/ECNU-3D-Blender/releases/download/witness-album-2026-12-15/ECNU-Witness-Score.wav
[srt]: https://github.com/ECNU-ICALK/ECNU-3D-Blender/releases/download/witness-album-2026-12-15/ECNU-Witness.srt
[release]: https://github.com/ECNU-ICALK/ECNU-3D-Blender/releases/tag/witness-album-2026-12-15
[tree]: https://github.com/ECNU-ICALK/ECNU-3D-Blender/tree/witness-album-2026-12-15
