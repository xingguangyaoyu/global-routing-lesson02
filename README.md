# GCell 布线图 · Global Routing Lesson 02

12 × 8 的版图，切成 4 × 2 个 GCell，会得到一张 8 个点、10 条边的图。这一课讲清这张图怎么来、上面的数字怎么算，以及溢出算出 1 之后布线器拿什么把它压回 0。

**7 幕 · 中文 5:57 / 英文 6:31 · 片中有可点的地方，片后有分步实验和 7 道题。**

## 这一课讲什么

| 幕 | 内容 |
|---|---|
| 1 | 整块版图，按 GCell 宽高切出列与行 |
| 2 | 坐标到格子：`i = ⌊x / 3⌋`、`j = ⌊y / 4⌋`，压线的 F 归右格 |
| 3 | 只连共边格子：10 条边、各点度数 |
| 4 | 一根 net 是一棵树：三端子按点对连 4 条，连成树 3 条；Steiner 点与 NP-hard |
| 5 | 容量：三条 net 压到同一行，usage 2/3/2 |
| 6 | 溢出之后：改走第 1 行，2/3/2 → 1/2/1，总溢出 1→0，代价是长度 3→5 |
| 7 | 换版图：尺寸和格子都变了，落点要重算 |

第 6 幕的「点此试一试」可以自己点两条候选路线，画面底部实时给出「总溢出 · 长度」。

片下的实验按右边三步走：放五个单元 → 在图上点出 N3 经过的 3 条横边 → 给 N4 选路。画布上的格子和连线都能直接点，第三步的 A / B 路线本身也可点，选中后第 0 行 usage 立刻预览（2 / 2 / 3 或 2 / 1 / 2）。

## 目录

```
index.html              站点入口，打开就是这个页面
css/  js/               运行层
media/zh.m4a, en.m4a    旁白音轨，片长以它为准（中 5:57 / 英 6:31）
evidence/               评审截图（关键帧、实验、检查点、英文、窄屏）
authoring/              scenes.json（文案与锚点）、lesson-design.json（设计索引）
                        model-check.py（独立复算）、timing-*.json（时间轴）
build_audio.py          重新合成旁白
serve.py                本地预览（带 Range，音频才能拖进度）
```

## 本地打开

```bash
python -X utf8 serve.py          # 默认 8123
# 打开 http://127.0.0.1:8123/
```

必须走 http：页面用 ES module，还要跳到音频中间某一秒。直接双击 `index.html` 会白屏或没有声音。

## 部署到 GitHub Pages

1. 新建仓库，把本目录里的**内容**拖到仓库根目录。
2. Settings → Pages → Source 选 `Deploy from a branch`，分支 `main`，目录 `/ (root)`。
3. 一两分钟后访问 `https://<用户名>.github.io/<仓库名>/`。

网页拖拽会跳过以点开头的文件，`.nojekyll` 可能要在网页上手建（Add file → Create new file，文件名 `.nojekyll`，内容留空）。它关掉 Jekyll 默认构建，站点才会原样输出；`.gitignore` 漏了不影响浏览。

## 数字怎么来的

```bash
python -X utf8 authoring/model-check.py      # 打印 json，并对自洽性做断言
```

模型：12×8 版图、GCell 3×4、容量 2；溢出 `ov = max(0, usage − cap)`。改文案或改数字后先跑它，跑不过说明画面与说法对不上。

## 重新生成旁白

```bash
python -X utf8 build_audio.py --only zh      # 只重做中文
python -X utf8 build_audio.py --only en      # 只重做英文
python -X utf8 build_audio.py --no-net       # 不联网，按已有切片重算时间轴
```

需要 `edge-tts` 与 `imageio-ffmpeg`，且能连到微软语音服务；断网用 `--no-net`。重跑会重建 `authoring/clips/`、`authoring/assembled/`（中间件，不入库），产物是 `media/*.m4a` 与 `js/data-*.mjs`。

## 已知限制

- 检查点卡片在画面下方，1366×768 下选项需略向下滚动。
- Steiner 点只作交代、未演示：4×2 的图太小，三端子最短树的分叉必然落在端子上，硬画会是假例子。
- 页面面向电脑浏览器；390 px 下 SVG 内字号偏小。
- 旁白为 TTS 合成；易读错的多音字已通过改写句子规避（如“再算一遍”“没有端子的格点”“第 0 列第 0 行”），未做真人逐句试听。

## 出处与许可

讲解结构、实验设定改编自 eda-learning《Global Routing for EDA》Lab 02 · routing graph（CC BY 4.0）；旁白文稿、动效、实验与题目为本人重写。代码见 `LICENSE`（MIT），教学文字与音视频沿用 CC BY 4.0，再改编请保留出处与本段说明。
