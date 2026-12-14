# 丽娃河畔 · 一堂课有多远？

一条丽娃河，十站有声漫游。站在华东师大中北校区的同一个位置，看 12 个年代的校园。走进 1951 年的思群堂，再到今天的理科大楼，最后回望那座礼堂。

## 直接体验

[进入在线版](https://ecnu-icalk.github.io/ECNU-3D-Blender/lesson/) 或解压[网页分享包](https://github.com/ECNU-ICALK/ECNU-3D-Blender/releases/download/v2.0.0/ECNU-Lesson-Share.zip)，双击 `ECNU-Lesson.html`，点击「开启有声漫游」。建议使用支持 WebGL 2 的新版 Chrome 或 Edge。画面与声音可离线播放，查阅校史原文需要网络。

- **跟着故事走**　空格暂停。部分历史场景会出现线索，点击可了解物件的来历。H 隐藏操作区。
- **按地点寻找**　点「路线」，地图编号直接进入现场，右侧列表从该章开头讲起。
- **留在原地**　点「今昔对照」拖动分界线。「校园漫步」可在地图中换地点，点「接着听」返回原进度。
- **自己走近**　按 V 切换「自由看」，拖动转头，WASD 移动，室外 Q/E 升降。手机使用方向按钮。

## 从源码构建

使用 Node.js 22 或 24，在含 `package.json` 的目录（仓库中的 `lesson/` 或源码包根目录）执行以下命令。

```sh
npm ci
npm test
npm run build:share
```

生成的 `ECNU-Lesson-Share.html` 可直接打开。部署到静态服务器时，用 `npm run build:pages` 输出 `build/pages/`，模型和音轨会分开加载。影片播放页 `watch.html` 连接 GitHub Releases 的 MP4。

原创代码用 MIT，原创模型和渲染用 CC BY 4.0。包内不含校史原照。

[本机问答](docs/本机模型.md) · [重建动画](docs/重建动画.md) · [十站校史](docs/十站校史.md) · [七幕考据](docs/七幕校史考据.md) · [楼宇分期](docs/楼宇分期.md) · [授权与致谢](docs/CREDITS.md)
