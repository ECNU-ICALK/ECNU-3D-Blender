# 从数学馆到理科大楼 · 三维镜头

这里沿用《丽娃河的两岸》的 WebGL 三维校园底模。输入为 [ECNU-Bell.html 单文件版](https://github.com/ECNU-ICALK/ECNU-3D-Blender/releases/download/v3.0.0/ECNU-Bell.html)。它也是 v3.1.0 校园宣传片使用的场景。拍摄时直接移动三维相机，不依赖现场照片或影片截图。

| 输出目录 | 画面与拍法 |
| --- | --- |
| math | 从丽娃河一侧斜向下降，靠近数学馆三层西侧 |
| entry | 从三楼门廊进入造机组工作间，向工作台缓缓推进 |
| hands | 从示波器沿工作台横移，停在接口板和测试探针前 |
| exhibit | 1974 年北京展览会的 DJS-130 展台，穿行在两位参观者之间 |
| demo | 从演示人员身旁绕向电传打字机和键盘 |
| old | 从丽虹桥上方向西转，沿河西校舍中轴回望三馆 |
| gate | 从行道树之间推进，抵达理科大楼东入口前的平台 |
| room | 理科大楼 B504 会议室，沿长桌外侧移动 |
| lab | 具身场景重建平台的摄像机阵列与机械臂 |
| robots | 双臂工作台与织物，保持两个夹具同时入镜 |
| river | 自丽虹桥南侧向东南方向拉升，观看河西理科大楼与沿岸建筑 |

math 与 old 均调用三维校园的 1975 年图层，分别用于 1972 年和 1979 年的年代示意。校舍位置参考史料，树木、路面和行人采用近似布置。entry、hands、exhibit 和 demo 使用校史模型的室内布景。造机组的活动参考[王西靖回忆](https://math.ecnu.edu.cn/wsysx/huanglp3.html)，人物均为虚构群像。

1974 年展会的题目未见记录，故在此片的三维场景中清除了原教学模型附带的示例程序，保留打字纸和齿孔。DJS-130 机柜参考[清华大学同型机照片](https://www.cs.tsinghua.edu.cn/info/1168/4234.htm)，展台布局与设备细节为示意。

lab 和 robots 中的科研设备是按学院公开资料制作的局部示意，未核定所在楼层与相邻关系。镜头展示设备布置，未复现实验过程。数据来源见[学院相关报道](https://cs.ecnu.edu.cn/33/35/c24535a734005/page.htm)。

## 导出

使用 Node.js 20.10 或更新版本、Chrome 和支持 WebGL 2 的设备。进入本目录，把下载好的 ECNU-Bell.html 放到此处。在 macOS 上默认使用应用程序目录的 Chrome，其他系统请设置环境变量 `CHROME` 指向浏览器可执行文件。如果上级项目已安装 playwright-core，可以跳过第一条命令。

```sh
npm install --no-save --package-lock=false playwright-core@1.66.0
STUDIO="$PWD/ECNU-Bell.html" node render.cjs ../campus
```

按每秒 24 帧输出。math 和 old 各 6 秒，从 00000.jpg 到 00143.jpg。entry 与 demo 各 7.25 秒，末帧 00173.jpg。hands 为 6.75 秒，末帧 00161.jpg。exhibit 为 5 秒，末帧 00119.jpg。其余镜头各 10 秒，从 00000.jpg 到 00239.jpg。画布为 1920×1080，中心 1920×900 用作宽银幕安全区。每帧在 180 度快门区间采集两次。已有的完整帧会保留，修改镜头后请指定新的输出目录。更改镜头的入口是 [camera.js](camera.js)。

只预览两个镜头的首、中、末帧时可以用下面这条命令。预览和正式输出使用不同目录。

```sh
W=960 FRAMES=0,120,239 STUDIO="$PWD/ECNU-Bell.html" node render.cjs ../preview lab,river
```

原创代码 MIT。原创场景与渲染 CC BY 4.0，署名 [ECNU-ICALK](https://github.com/ECNU-ICALK/ECNU-3D-Blender)。地图 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，其余素材按各自许可使用。
