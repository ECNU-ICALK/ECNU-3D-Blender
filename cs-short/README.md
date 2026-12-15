# 从数学馆到理科大楼 · 那扇门

[播放短片](https://ecnu-icalk.github.io/ECNU-3D-Blender/cs-short/) · [下载成片与工程](https://github.com/ECNU-ICALK/ECNU-3D-Blender/releases/tag/ecnu-cs-short-2026-12-15) · [校史与科研出处](facts.md) · [之前的师生篇](https://ecnu-icalk.github.io/ECNU-3D-Blender/csfilm/)

谁会在半夜敲老师的宿舍门？从一次机房故障说起，到数学馆找当年的造机组，再回理科大楼看看华师大计算机人今天在研究什么。全片 2 分 42.25 秒，24 fps，9 章。

## 从一个镜头学起

下载 [Blender 工程](https://github.com/ECNU-ICALK/ECNU-3D-Blender/releases/download/ecnu-cs-short-2026-12-15/ECNU-CS-Short-Study.blend)，用 Blender 4.5 LTS 打开。第 06、07 景对照同一组计算关系在两个模块间的不同分配。工程有 [7 个静态场景和 14 台相机](learn3d/)。动画、屏幕文字和后期效果由网页渲染器制作。

| 想改的内容 | 从这里开始 |
| --- | --- |
| 旁白、字幕和章节 | [script.py](script.py)、[cuts.py](cuts.py)，配音随源码提供。换词后替换对应编号的 MP3，再运行 scan.py 和 cuts.py。 |
| 两块模块之间的连线 | [chips.js](chips.js) 的 update 控制重排和光脉冲。 |
| 手机长焦抓拍 | [overlay.js](overlay.js) 与 [studio.js](studio.js) 在三维公交镜头上同步取景框和快门。 |
| 实验室从格线显现 | [space.js](space.js) 在 [校园室内模型](inside/) 上使用片元着色器扫过空间。 |
| 音乐、拟音和旁白 | [score.py](score.py) 按镜头节奏生成配乐，[mix.py](mix.py) 生成敲门、列车和快门等声音。 |

## 重建影片

使用 Node.js 22、Python 3.11 或以上、NumPy 2、Chrome 和带 libx264 的 FFmpeg。字体按 macOS 宋体、苹方排版。其他系统通过 CHROME 和 FF 指定程序路径，并按需替换字体。首次构建下载约 71 MB 的三维校园模型，预留约 6 GB 工作空间。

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

成片写入 release 目录。重做镜头时请在空的输出目录渲染，脚本会跳过已有帧。单独预览量子镜头可用 `node render.cjs chips preview 960 0.15,0.80`。离线播放时将下载的 HTML 和同名 MP4 放在一起，选择本地视频也可以。

[制作署名](https://github.com/ECNU-ICALK/ECNU-3D-Blender/blob/main/lesson/docs/CREDITS.md) · 原创代码 MIT，原创模型与渲染 CC BY 4.0。地图 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)。旁白由 Microsoft Edge 语音合成，配音及第三方素材按各自适用条款使用。
