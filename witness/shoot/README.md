# 丽娃河的两岸 · 第一人称校园镜头

本目录生成 23 段三维场景底片，每段 8 秒、24 帧/秒。每帧大小为 1920 × 1080，剪辑时可上下各裁 90 像素。第一人称手部、道具、声音与字幕由上一级工程合成。

## 试拍

从仓库里的 `witness/shoot` 目录运行。需要 Node.js 22 或更高版本、支持 WebGL 2 的 Chrome 和中文字体。若 Chrome 装在 macOS 默认位置以外，将 `CHROME` 环境变量设为浏览器的可执行文件路径。

```sh
npm --prefix ../../lesson ci
npm install --no-save --package-lock=false playwright-core@1.66.0
W=960 FRAMES=0,96,191 node render.cjs ../proof class55,reunion90,invite,posed
```

`render.cjs` 读取同一仓库的 `lesson/ECNU-Bell.html`、`lesson/src` 和 `river/boat.js`，使用其本地依赖。如果目录布局不同，可设置 `STUDIO` 指向 HTML 文件，并设置 `RIVER` 指向船只源码所在目录。

## 全部输出

```sh
node render.cjs ../campus
python3 -m pip install Pillow
python3 verify.py ../campus
```

输出约 1.8 GB，文件名从 `00000.jpg` 到 `00191.jpg`。渲染器保留已存在的有效帧。更改画幅或镜头时另选空目录。可选的 `verify.py` 核验数量、尺寸、亮度与相邻帧的变化。

## 镜头是怎样搭起来的

- `inject.cjs` 在内存中组合校园模型工具、舞蹈和读书船。原工程保持不变。
- `camera.js` 使用以米为单位的东、北、高坐标，分别插值眼睛与注视点。走路时叠加轻微起伏，每帧在两个时刻采样。校门和合影重复使用同一条相机路径。
- `crowd.js` 安排自行车、行人和借阅队伍。`custom.js` 给理科大楼 B112 增加匿名听众和课堂图示。
- `cast.js` 在三维场景中重新排布课堂和合影。`hosting.js` 用手臂姿势、分步侧移和对白音量驱动的口型完成邀请（本镜头第 1.5 秒起声）。最后一张合影中，前排左数第四张空椅有了主人。

| 地点 | 镜头名 |
| --- | --- |
| 丽虹桥、丽娃河、校园步行与航拍 | bridge、back、boat、walk、air |
| 群贤堂、大夏校门、思群堂与迎新 | oldhall、leave、return46、found、welcome |
| 数学馆合影、重聚、今天的邀请与合照 | class55、reunion90、approach、invite、posed |
| 文史楼课堂、数学馆造机组、共青操场、答辩 | lesson61、build72、dance、defense |
| 逸夫图书馆、两代校门、理科大楼 B112 | lib89、gate94、gate、today |

## 史料与艺术处理

[1955 年的毕业合影与 1990 年的同地重聚](https://math.ecnu.edu.cn/wsysx/zyy33.html)启发了三次构图。1990 年去掉了门楣题字，今天让镜头后的人也进入画面。师生均为程序生成的虚构角色。未使用人物原图或真人面部扫描。

场地沿用原工程最接近的年代模型。1961 年板书、造机设备、答辩教室、图书馆排队、服装、动作和船行路线含艺术推定。师生年龄和席位为群像设计，不能用于识别个人。详见[本片史料索引](../facts.md)。

原创代码采用 MIT，原创模型和渲染采用 CC BY 4.0。校园地图数据与第三方依赖沿用仓库注明的许可。
