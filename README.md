<div align="center">
  <img src="assets/favicon.svg" width="64" alt="章句">
  <h1>章句 · 复习站</h1>
  <p>外国文学 · 中国当代文学 · 语言学概论</p>
  <p><strong>3 门课程 · 19 个阶段 · 79 个专题 · 481 道题 · 5 种题型 · 3 套模拟卷</strong></p>
</div>

解压后双击 `index.html`，即可离线练习。网页无需注册，复习进度和错题保存在当前浏览器，各科分开记录。也可以直接阅读各模块的 Markdown 题库。

| 科目 | 阶段 | 专题 | 常识选择 | 名词选择 | 名词解释 | 简答 | 论述 | 模拟卷 | 总题数 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [外国文学](modules/foreign/question-bank.md) | 4 | 16 | 74 | 23 | 9 | 12 | 17 | 0 | 135 |
| [中国当代文学](modules/contemporary/question-bank.md) | 5 | 27 | 111 | 32 | 22 | 23 | 18 | 3 | 206 |
| [语言学概论](modules/linguistics/question-bank.md) | 10 | 36 | 80 | 25 | 15 | 10 | 10 | 0 | 140 |

## 如何复习

1. **按专题练习。** 首页每个专题附一条复习线索。先辨析概念，再试着用例子、语言事实或文本细节支持自己的判断。
2. **按问题查找。** 进入「题库」，可组合筛选阶段、专题、题型，搜索术语、作家作品、学者或例证。点「练习当前结果」即可单独练这一组。
3. **查看解析。** 选择题提交后判分。主观题先回忆，再对照要点和参考答案自评。答错或标记为「没记住」「有点模糊」的题会进入「待复习」。
4. **整卷练习。** 中国当代文学有三套模拟卷，每卷作答 10 道选择、4 道名词解释、4 道简答、1 道论述（二选一）。可先查看整卷，自选一道论述题。建议用时 120 分钟，选做方式与时限仅供模拟练习。

### 三条复习路线

- **外国文学**：古希腊罗马 → 中世纪 → 文艺复兴 → 17 世纪古典主义。读《俄狄浦斯王》时，先看报信人的话怎样改变局面，再用亚里士多德《诗学》中的“突转”和“发现”分析戏剧效果。
- **中国当代文学**：十七年文学 → 文革文学 → 新时期文学 → 九十年代文学 → 新世纪文学。读《创业史》时，先比较梁家父子的选择，再看严家炎和柳青怎样评价人物的典型性。
- **语言学概论**：导言与九章（语言的功能、符号系统、语音和音系、语法、语义和语用、文字、语言演变与分化、语言的接触、语言系统的演变）。复习时先分清定义和区分标准，再用一个语言事实说明；论述题注意把概念、机制和例证连起来。

跨时期作品按讨论的问题归入专题。作品解读、概念辨析和语言事实提供可供论证的读法；文献及批评观点注明作者与篇名。外部延伸阅读需要联网，练习和查看解析可完全离线完成。

![三科切换与外国文学首页](docs/preview-home.jpg)
![中国当代文学选择题解析](docs/preview-quiz.jpg)
![语言学概论选择题与延伸阅读](docs/preview-linguistics.jpg)

## 部署到 GitHub Pages

1. 将本目录的文件和子目录放到仓库根目录，确保 `index.html` 与 `assets/`、`modules/` 同级。使用网页上传时，先解压，再把解压目录中的内容拖入仓库根目录，保留原有目录结构。
2. 在 **Settings → Pages → Build and deployment** 选择 **Deploy from a branch**，分支选 `main`，目录选 `/ (root)`，保存。
3. 若使用 GitHub 默认地址，保持 **Custom domain** 为空。更新原有仓库时，请同时确认根目录没有旧的 `CNAME` 文件；网页上传不会自动删除旧文件。
4. 部署完成后，使用 Pages 显示的地址。网址末尾加 `#foreign`、`#contemporary` 或 `#linguistics` 可直达对应科目。

本地文件与在线网页的浏览器存储相互独立。更新相同地址下的页面会沿用已有题目的进度；外国文学旧版进度（键 `zhangju-foreign-literature-v1`）会自动迁移到新键 `zhangju-foreign-literature-v2`。

## 模块化结构与新增课程

网站运行时只加载 `modules/manifest.js` 中登记的模块脚本。每门课是一个独立文件夹：

```text
index.html
assets/                 站点外壳：动态加载模块、导航、主题切换
modules/
  manifest.js           课程登记处（只列 module.js 路径，顺序即按钮顺序）
  foreign/              外国文学：module.js + question-bank.md
  contemporary/         中国当代文学：module.js + question-bank.md
  linguistics/          语言学概论：module.js + question-bank.md
  _template/            新课程复制起点（不会被网站加载）
tools/                  可选的校验、整理与 Markdown 导出脚本
docs/                   README 截图
```

每个 `modules/<key>/module.js` 用统一包装登记一份对象：

```js
(window.ZHANGJU_MODULES = window.ZHANGJU_MODULES || []).push({
  config: { /* 页面文案、外观、独立存储键 */ },
  bank:   { /* 题库、阶段专题、题型、来源、可选模拟卷 */ },
  checks: { /* 可选：给校验脚本的预期题量等 */ }
});
```

### 新增一门课（只需改两处，无需运行构建脚本）

1. **复制模板文件夹**：把 `modules/_template/` 复制为 `modules/<key>/`。`<key>` 只用小写字母、数字和连字符，例如 `modern-history`。
2. **修改新目录中的 `module.js`**：
   - 把 `config.key` 改成目录名 `<key>`；把 `config.storageKey` 改成不与其他课程重复的新键（建议 `zhangju-<key>-v1`）。
   - 替换 `label`、`navLabel`、`brandTitle`、`pageTitle`、`hero`、`about`、`ui` 等页面文案。
   - 按原有结构改写 `bank.meta`、`bank.periods`、`bank.types`、`bank.items`。可参考 `modules/linguistics/module.js` 中的题目写法和 `theme` 配色。
   - `checks` 可以整段删除，也可以按实际题量重写；不写 `checks` 时，校验脚本只检查通用结构。没有模拟卷就不写 `mockExams`，导航里的“模拟卷”会自动隐藏。
3. **登记模块**：打开 `modules/manifest.js`，在 `window.ZHANGJU_MODULE_PATHS` 数组里加一行 `"modules/<key>/module.js"`。数组顺序就是顶部课程按钮的顺序。不要把 `_template` 登记进去。
4. **上传**：通过 GitHub 网页把新的 `modules/<key>/` 文件夹和修改后的 `modules/manifest.js` 按原目录结构上传或替换即可，网站会自动出现新课程按钮。无需运行任何本地脚本。

更细的字段说明见 `modules/_template/README.md`。要点如下：

- `bank.items` 的 `order` 从 1 连续编号；同一专题内按 `knowledge`（常识选择题）、`termChoice`（名词选择题）、`term`（名词解释）、`short`（简答）、`essay`（论述）的固定顺序排列；专题与阶段按 `bank.periods` 的顺序出现。题型名称可以按学科调整，五个键名和两个选择题、三个主观题的搭配保持不变。
- 每道题的 `source` 包含 `kind`（知识类别，可自定义）、`work`（文献、观点或知识解释的名称）、`note`（知识解释）和可选的 `refs` 延伸阅读。`refs.label` 必须与 `bank.meta.sources[].title` 完全一致，`meta.sources` 中的每一项都要至少被一道题引用，链接使用 `https`。
- `source` 写知识解释、作品或文献观点，不写页码、课堂出处或内部资料。原始教学文档、扫描件、内部资料、学生作业等不要放进公开仓库或上传包。

### 本地校验（可选）

日常新增或修改课程不要求运行脚本。若本机装有 Python 3，可在仓库根目录运行：

```sh
python tools/export_markdown.py   # 按 module.js 重新导出各模块 question-bank.md
python tools/check_banks.py       # 校验结构、题量、来源、模拟卷、Markdown 与模块是否一致
```

`tools/sync_data.py` 可把 `module.js` 重新排版为统一缩进。`tools/check_banks.py` 会检查：字段与题号、选项、答案与解析、主观题要点、来源链接与引用、跨模块题目 ID 重复、模块自带的 `checks` 预期、Markdown 导出一致性，以及 `modules/` 下是否已有未登记到 `manifest.js` 的课程目录。若只想直接上传，跳过这些命令即可。

`modules/_template/` 也会被一起校验（不计入正式题目）。语言学概论的公开来源链接列在网站的「说明」页；不同理论流派的表述可能有差异，参考答案用于帮助组织思路。

## 使用声明

**仅供学习交流，禁止商用。** 题目与参考答案为复习整理，不代表官方评分标准。原作品、文献与公开资料的权利归相应权利人所有。仓库与上传包不含原始教学文档、扫描件、内部资料或学生作业。如发现勘误，欢迎在 Issues 中注明科目、题号、建议更正内容和相关文献。
