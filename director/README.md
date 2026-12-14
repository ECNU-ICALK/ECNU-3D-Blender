# 从一句问路到七个年代

[成片](https://ecnu-icalk.github.io/ECNU-3D-Blender/lesson/watch-bell.html) · [拖动分界线看转场，分轨听声音](https://ecnu-icalk.github.io/ECNU-3D-Blender/lesson/notes.html) · [发行文件](https://github.com/ECNU-ICALK/ECNU-3D-Blender/releases/tag/v3.0.0)

## 先打开现成工程

[ECNU-Bell.blend](https://github.com/ECNU-ICALK/ECNU-3D-Blender/releases/download/v3.0.0/ECNU-Bell.blend) 用 Blender 4.5 LTS 直接打开，空格播放，F12 渲染当前帧。主时间线 1–2304 帧，24 fps。第 23、24 号集合是主角、步行同学和单车。第 1152 与 1153 帧可以比较校门。Blender 有内嵌声音，字幕和片尾字卡由网页渲染器合成。两者的材质、灯光与景深会有区别。

## 运行和修改

使用 Node.js 20.10 以上版本。以下命令从本目录 director 开始。源码 ZIP、Git 仓库都保留上级目录中的 lesson 和 docs。

```sh
cd ../lesson
npm ci
npm test
npm run build
cd ../director
node test-movie.mjs
```

| 想改的内容 | 入口 |
| --- | --- |
| 主角行进、镜头、摄影焦点 | [track.js](../lesson/src/river/track.js) |
| 服装、步态、眨眼、书签和嘴型 | [guide.js](../lesson/src/river/guide.js) · [speech.py](speech.py) |
| 同行学生和骑车人 | [procession.js](../lesson/src/river/procession.js) |
| 光照、树木和建筑 | [渲染器](../lesson/src/renderer.js) · [树木](../lesson/src/foliage.js) · [校门](../lesson/src/gate.js) |
| 竖屏机位、宽屏字卡和字幕 | [bellMobile.js](../lesson/src/river/bellMobile.js) · [bellPicture.js](../lesson/src/river/bellPicture.js) · [bellLines.json](../lesson/src/river/bellLines.json) |
| 播放、漫步、对照 | [foyer.js](../lesson/src/river/foyer.js) · [app.js](../lesson/src/app.js) |

## 从三维场景输出视频

需要桌面 Chrome、Python 3.11 以上、NumPy 2、含 libx264 的 FFmpeg。默认使用 macOS 的系统 Chrome，其他位置请先设置环境变量 CHROME。下列命令用 Bash 运行，预留约 8 GB。改变镜头后先移走旧帧目录，采集器会跳过已存在帧。

```sh
npm install --no-save --package-lock=false playwright-core@1.66.0
node render.cjs
TALL=1 node render.cjs
python3 encode.py
python3 validate.py
node poster.cjs ../lesson/ECNU-Bell.html covers
```

横版写入 filmframes，竖版写入 mobileframes，成片写入 release。两台相机使用同一条行进时间线。竖屏单独计算朝向、视野和文字安全区。每个电影帧按两次快门采样取平均，再加文字。字体、显卡、浏览器和视频编码版本都可能影响最终像素。

## 从分轨改声音

已附成品音轨和 18 条合成对白，不需要重新请求语音服务。若更换对白，核对 lines.json 与 voice 中的文件，按需要调整 mix.py 的断句。下面命令会更新网页的音频、字幕和嘴型数据，完成后重新执行网页构建。

```sh
python3 music/compose.py
python3 music/verify.py
python3 mix.py
python3 speech.py
```

[配乐与拟音](music/README.md)由程序合成。dialog.py 是可选的联网工具，调用 uvx 和 edge-tts，使用脚本内的台词写入 lines.json，保留已有的对白文件。第三方服务按各自条款使用。

## 重建 Blender

仅从头重建需要另取[精修底模](https://github.com/ECNU-ICALK/ECNU-3D-Blender/releases/download/v3.0.0/ECNU-Lesson-Detail.blend)。先装好网页依赖，把底模放在本目录，确保 Blender 命令可用。下面的命令会生成新的文件，需预留临时空间。

```sh
node frames.mjs
python3 native/rebuild.py ECNU-Lesson-Detail.blend new.blend --frames frames.json --lesson ../lesson --blender blender
```

[重建原理](native/README.md) · [发布前检查](REVIEW.md) · [授权](../lesson/docs/CREDITS.md)
