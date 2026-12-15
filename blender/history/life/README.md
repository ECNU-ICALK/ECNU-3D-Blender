# 把网页里的步行、骑行和公交动画带回 Blender

[下载练习工程](https://github.com/ECNU-ICALK/ECNU-3D-Blender/releases/download/archive-2026-12-15/ecnu-07-life-exercise.blend) · [下载 v1.0.0 底模](https://github.com/ECNU-ICALK/ECNU-3D-Blender/releases/download/v1.0.0/ECNU-Zhongbei.blend)

历史 v1.1.0 和 v1.2.0 工程中，64 名步行者有 16 名沿路径移动却缺少关节动画。早期导出脚本把步幅记成了 `1.346 * (i % 4)`，每四组就有一组周期为零。这里使用 [people.js](../../../web/src/people.js) 的 `1.346 + 0.018 * (i % 4)`。旧工程保留原样。

## 复现

使用带完整 `web/` 和 `blender/` 目录的仓库，在仓库根目录准备好 v1.0.0 的 `ECNU-Zhongbei.blend`。需要 Node.js 20.10 以上和 Blender 4.5 LTS。将 `blender` 换成对应的可执行文件路径。

```sh
npm ci --prefix web
node blender/history/life/emit.mjs motion-demo
blender -b --factory-startup --disable-autoexec ECNU-Zhongbei.blend --python-exit-code 1 -P blender/history/life/add.py -- motion-demo
```

第一步安装现有网页项目的依赖。第二步用 [sample.mjs](sample.mjs) 写出网格和 110 条运动路径，目录 `motion-demo` 需要是新目录。第三步运行 [add.py](add.py) 读取数据，调用 [botany.py](../../botany.py) 更新树冠，并把新工程写入 `motion-demo/exercise-*/`。

打开练习工程后，找到「18 校园日常」集合，跳到第 801 帧看校外公交，第 849 帧开始向校内行进。检查步行者的子物体时，可在曲线编辑器中看到循环关节动画。复测时第 850 帧和第 855 帧的 64 组步行关节均有变化。

这是由 v1.0.0 和校园日常模块生成的独立练习，未包含后续逐楼建模与校史章节。人物和公交均为情景模拟。
