# 丽娃河的两岸

[播放与人物索引](https://ecnu-icalk.github.io/ECNU-3D-Blender/lesson/watch-river.html) · [人物与校史出处](facts.md) · [下载影片、字幕和分轨](https://github.com/ECNU-ICALK/ECNU-3D-Blender/releases/tag/v3.1.0)

开头问老同学约在河东还是河西。沿着中山北路进校，用同一机位看校门和群贤堂的变迁。在河东，一本书从馆长的肩头传到教师的手里。在河西，学生从造计算机到教机器辨认校园。片尾回到同一座桥。

## 找到想改的地方

| 文件 | 用途 |
| --- | --- |
| [track.js](track.js) | 276 秒镜头表。fly 在本地东、北、天坐标中移动相机和焦点，单位为米。play 调用十站校史，follow 和 cameo 复用之前的角色动作。 |
| [boat.js](boat.js) | 船体曲面、读书群像、倒影和尾流。故事依据校方报道，船型、人数和航线是推定。 |
| [graphics.js](graphics.js) | 将三维地标投到屏幕上。两处年代对照分别渲染两个时期，沿同一相机画面揭开。第 228 秒从校园底图过渡到建筑。 |
| [dialog.py](dialog.py) · [cuts.py](cuts.py) · [mix.py](mix.py) | 已配好 41 段中文合成旁白。按句间停顿生成字幕，并把音乐和环境声混入影片。 |
| [music](music/) | 用 NumPy 从零合成配乐与拟音。 |
| [观影页源码](../lesson/src/watch-river.html) | 同步章节与位置，按人物和年代选看。片中时码和互动场景时码各自独立。 |

## 重新生成

使用 Node.js 20.10 以上、Chrome、Python 3.11 以上与 NumPy 2、支持 libx264 的 FFmpeg。macOS 默认使用应用程序目录下的 Chrome。其他系统设环境变量 CHROME 指向浏览器可执行文件。FFmpeg 可加入 PATH 或设环境变量 FF。建议预留约 10 GB 磁盘。以下命令从仓库或源码包根目录执行。

```sh
cd lesson
npm ci
npm run build
cd ../river
npm ci
python3 -m pip install "numpy>=2"
node prepare.cjs
python3 cuts.py
node render.cjs preview samples 270,1224,1812,3330,5597
```

查看 samples 中的五张预览。完整输出可运行以下命令。

```sh
python3 music/compose.py
python3 music/foley.py
python3 music/verify.py
python3 mix.py
node render.cjs film frames
python3 encode.py
python3 validate.py
```

影片在 release 文件夹，高清 1920 × 1080，流畅 1280 × 720，24 帧每秒，均有八章和画内中文字幕。另附 SRT 供剪辑。渲染器默认跳过已有帧，改动镜头后请指定新目录或设置 FORCE=1。可按帧区间渲染，例如 `node render.cjs film frames 3646:3744`。封面可用 `node render.cjs poster covers 251,46` 生成。字幕、字体、抗锯齿及音频编码会随平台略有差异。旁白已经随包提供，重新合成时才需要联网和 Edge TTS。

[离线观影页](../docs/lesson/watch-river.html) 和两版 MP4、ECNU-River.jpg 放在同一目录即可播放。外部原文与三维入口需联网。[三维校园](../lesson/) 也可单独构建后本地使用。

## 素材与边界

本片的 6,624 帧由 WebGL 引擎渲染，完整镜头表在本目录。可在 [Blender 校园底模](https://github.com/ECNU-ICALK/ECNU-3D-Blender/releases/download/v3.0.0/ECNU-Lesson-Detail.blend) 研究建筑和历史场景，或在 [上一部影片的 Blender 工程](https://github.com/ECNU-ICALK/ECNU-3D-Blender/releases/download/v3.0.0/ECNU-Bell.blend) 研究角色动画。两份工程使用各自原来的时间线。

史实与口述来自校方等公开资料。片中师生均为虚构群像。1930 年是大夏大学迁入的年份，华东师大成立于 1951 年。历史标注按事件年份，校园布景选用相近的分期模型。年代、服饰、树木、室内布置和路线压缩的说明见[校核表](facts.md)。未打包参考照片。

原创代码 MIT，原创模型和渲染 CC BY 4.0。地图 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，地图数据和第三方声音、字体等适用各自条款，详见[署名](../lesson/docs/CREDITS.md)。
