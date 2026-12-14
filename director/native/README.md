# 《这一程，我带你》Blender 导演工程

用 Blender 4.5 LTS 打开 ECNU-Bell.blend，选择主场景「00 · 这一程，我带你」。空格播放，方向键逐帧检查，F12 渲染当前帧。共 2,304 帧，24 帧每秒，画幅 2560 × 1072。打开工程无需运行脚本。

第 23 号集合包含摄影机和各代同学，第 24 号集合包含行人及骑车者。展开人物网格的数据属性可编辑形态键。时间线标有校园分期，片尾接棒仍在 2026 年校园。文本「05 · 台词与帧号」可对照声音。材质、颜色、景深和光照使用 Blender 原生实现，和网页实时画面有差异。人物、衣着与动作属创作演绎。

## 从上版底模重建

准备上版精修底模 ECNU-Lesson-Detail.blend、配套网页源码、Node.js 20.10 以上、Python 3 和 NumPy，以及 Blender 4.5 LTS。先在网页项目根目录运行 npm ci，再从本工具所在目录执行以下命令。按实际位置替换相对路径，输出文件须为新文件。

```sh
python3 rebuild.py ECNU-Lesson-Detail.blend ECNU-Bell-rebuilt.blend --lesson ../../lesson --blender blender
```

如已导出摄影机帧表，可附加 `--frames frames.json`。默认读取网页项目的 `assets/bell.m4a`，也可用 `--audio` 指定本片混音，或用 `--silent` 制作无声工程。脚本自动清除采样临时目录。

1. `sample_guide.mjs` 调用网页的轨迹、主角和同行者模块，采集每帧局部几何、顶点色和变换。
2. `compress_motion.py` 通过时间协方差分解压缩人物和书签形变。原始运动样本只在构建时使用。
3. `build_bell.py` 按原工程各年的显隐曲线重排校园，恢复外墙，替换旧影片演员、音轨和摄影机，写入独立副本。
4. `verify_bell.py` 重新打开副本，核对每帧镜头、角色出场、年代切换、形变采样和音频校验值。

保留底模中的 CC0 天空环境光和地图署名。工程无校园实拍原图。原创代码按 MIT 许可，原创模型及渲染按 CC BY 4.0 许可。地图数据 © OpenStreetMap contributors，ODbL 1.0。
