# 三维校园与七个年代

[在线进入](https://ecnu-icalk.github.io/ECNU-3D-Blender/lesson/) · [离线单文件](https://github.com/ECNU-ICALK/ECNU-3D-Blender/releases/download/v3.0.0/ECNU-Bell.html) · [直接看视频](https://ecnu-icalk.github.io/ECNU-3D-Blender/lesson/watch-bell.html)

用支持 WebGL 2 的新版 Chrome 或 Edge 打开。网页短片、十站校史、年代对照和漫步可离线使用。若离线版还希望从「直接看视频」打开电影，请把 ECNU-Bell.mp4 放在 HTML 旁边。查看外部史料需联网。

- 点击片中的「自由漫步」，再点「返回影片」接着看。WASD 行走，拖动转头，左右方向键切换年代。
- 可直达[老校门](https://ecnu-icalk.github.io/ECNU-3D-Blender/lesson/?spot=gate&year=1930&return=bell)、[理科大楼](https://ecnu-icalk.github.io/ECNU-3D-Blender/lesson/?spot=towers&year=2026)、[计算机楼](https://ecnu-icalk.github.io/ECNU-3D-Blender/lesson/?spot=computer&year=2026)或[十站校史最后一站](https://ecnu-icalk.github.io/ECNU-3D-Blender/lesson/?lesson&time=380&pause)。计算机学院位于理科大楼。
- 短片用了 7 个校园年份。自由漫步提供 12 个模型年份。片尾换人时沿用当代布景。

## 自己构建

安装 Node.js 20.10 以上版本，在本目录运行以下命令。

```sh
npm ci
npm test
npm run build
npm run build:pages
```

单文件为 ECNU-Bell.html。静态网站根目录为 build/pages/，需要 HTTP 服务器。三个音轨按入口加载。视频播放页使用公开发行的 MP4。网页、镜头和人物的入口见[制作说明](../director/README.md)。

[校史资料](docs/十站校史.md) · [楼宇分期](docs/楼宇分期.md) · [七幕考据](docs/七幕校史考据.md) · [长片重建](docs/重建动画.md) · [工程署名](docs/CREDITS.md)
