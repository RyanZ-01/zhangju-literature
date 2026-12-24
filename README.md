<div align="center">
  <img src="assets/favicon.svg" width="64" alt="章句图标">
  <h1>章句 · 外国文学复习站</h1>
  <p><strong>把重点，读成自己的。</strong></p>
  <p>面向汉语言文学专业同学的期末复习站<br>
  4 个文学史阶段 · 5 种题型 · 135 道题 · 纯静态 · 离线可用</p>
  <p>
    <img src="https://img.shields.io/badge/HTML%20%2B%20CSS%20%2B%20JS-Vanilla-1f6f5c?style=flat-square" alt="HTML + CSS + JS">
    <img src="https://img.shields.io/badge/build-none-8a6d3b?style=flat-square" alt="No build step">
    <img src="https://img.shields.io/badge/offline-ready-c0492c?style=flat-square" alt="Offline ready">
    <img src="https://img.shields.io/badge/questions-135-1f6f5c?style=flat-square" alt="135 questions">
    <img src="https://img.shields.io/badge/purpose-learning%20exchange-8a6d3b?style=flat-square" alt="For learning exchange only">
  </p>
</div>

## 项目简介

**章句 · 外国文学复习站** 是一个纯静态的外国文学期末复习网页，覆盖 **古希腊罗马、中世纪、文艺复兴、17 世纪古典主义** 四个阶段，把课程 PPT 与公开权威资料中的考点整理成 **5 种题型、135 道题**。

- **选择题即选即判**：四选一，作答后立即显示对错、解析与出处，自动记为“已掌握”或进入“待复习”。
- **主观题先回忆再看答案**：名词解释、简答题、论述题按“先回忆 → 展开答案与要点 → 三档自评”的流程复习。
- **零依赖、零构建**：原生 HTML / CSS / JavaScript，不需要安装依赖，也不依赖后端或数据库。
- **离线可用**：双击 `index.html` 即可刷题；复习进度保存在浏览器本地。
- **只做学习交流**：题目与答案均为学习整理，不是老师下发的官方标准答案。

## 界面预览

<p align="center">
  <img src="docs/preview-home.jpg" width="86%" alt="首页：按题型专项或按文学史阶段开始复习">
</p>
<p align="center"><sub>首页：按题型专项或按文学史阶段开始复习</sub></p>

<p align="center">
  <img src="docs/preview-quiz.jpg" width="86%" alt="选择题：选完即判，解析与出处同步展开，自动归档到待复习">
</p>
<p align="center"><sub>选择题：选完即判，解析与出处同步展开，自动归档到“待复习”</sub></p>

## 功能亮点

| 功能 | 说明 |
|---|---|
| 五种题型 | 文学常识选择题、名词解释选择题、名词解释、简答题、论述题 |
| 两种练法 | 选择题“即选即判 + 自动归档”；主观题“先回忆 → 展开答案 → 三档自评” |
| 待复习队列 | 答错的选择题、自评“没记住 / 有点模糊”的主观题会自动进入队列，答对或标为“掌握了”后移出 |
| 两种入口 | 按题型专项练习，或按文学史阶段练习（阶段内可再按题型切片） |
| 题库总览 | 支持关键词全文搜索，按阶段、题型筛选，直接展开答案、解析与出处 |
| 逐题出处 | 127 题标注课程 PPT 与幻灯片页码；7 题但丁专题据网络权威来源补充；1 题教材补充 |
| 本地进度 | 使用 `localStorage` 保存，刷新不丢；自动迁移 v1 旧进度 |
| 键盘操作 | 支持 `1`–`4` / `A`–`D` 作答、`Enter` / `→` 下一题、`空格` 展开答案、`1/2/3` 自评 |
| 响应式 | 适配桌面与手机浏览器 |

## 题库分布

| 文学史阶段 | 文学常识选择题 | 名词解释选择题 | 名词解释 | 简答题 | 论述题 | 合计 |
|---|---:|---:|---:|---:|---:|---:|
| 一、古希腊罗马 | 18 | 6 | 2 | 6 | 2 | 34 |
| 二、中世纪 | 21 | 7 | 2 | 2 | 5 | 37 |
| 三、文艺复兴 | 18 | 6 | 3 | 2 | 7 | 36 |
| 四、17世纪古典主义 | 17 | 4 | 2 | 2 | 3 | 28 |
| **合计** | **74** | **23** | **9** | **12** | **17** | **135** |

- **沿用 v1 的 22 题**：论述题 17、简答题 3（海伦与“不和的金苹果”、酒神与古希腊戏剧、古希腊三大悲剧诗人）、名词解释 2（十四行诗、三一律）。这 22 题的题目与答案保持原样。
- **v2 新增 113 题**：文学常识选择 74、名词解释选择 23、名词解释 7（荷马史诗、命运悲剧、破晓歌、列那狐传奇、人文主义、流浪汉小说、古典主义）、简答题 9。
- **选择题答案位置已均衡打乱**（A 28 / B 26 / C 22 / D 21），解析中出现的选项字母指代也已同步校正。

## 快速开始

### 方式一：直接打开（推荐给同学）

解压后双击 `index.html`，用 Chrome / Edge / Firefox 打开即可，不需要联网，也不需要安装任何环境。

最小运行文件只有三部分：

```
index.html
assets/
data/
```

> 复习进度保存在当前浏览器的 `localStorage` 中（键名 `zhangju-foreign-literature-v2`），换设备或换浏览器不会同步。旧版 `zhangju-foreign-literature-v1` 的进度会在首次打开时自动迁移。

### 方式二：本地服务器预览

在项目目录执行：

```bash
python -m http.server 8765
```

然后访问 <http://localhost:8765/>。

### 方式三：部署到 GitHub Pages

1. 新建 GitHub 仓库，把本目录内容上传到仓库**根目录**（确保 `index.html` 在根目录）。
2. 打开仓库 `Settings → Pages`，在 `Build and deployment` 中选择 `Deploy from a branch`，分支选 `main`、目录选 `/ (root)`，保存。
3. 等待 1–2 分钟，访问 `https://<你的用户名>.github.io/<仓库名>/`。

无需构建步骤；如果仓库名是 `<你的用户名>.github.io`，则直接访问 `https://<你的用户名>.github.io/`。页面内全部使用相对路径，也可以直接导入 Vercel / Netlify 等静态托管平台。

## 目录结构

```
.
├─ index.html                  页面入口
├─ assets/
│  ├─ styles.css               样式（纸张与墨绿色调，含选择题与题型卡片）
│  ├─ app.js                   复习、判分、自评、待复习、筛选与搜索逻辑
│  └─ favicon.svg              站点图标
├─ data/
│  ├─ foreign-literature.json  结构化题库（主数据，可编辑）
│  └─ foreign-literature.js    同内容 JS 包装，供 index.html 直接加载
├─ docs/                       README 预览截图
├─ tools/
│  ├─ sync_data.py             JSON → JS 同步脚本
│  └─ export_markdown.py       JSON → Markdown 题解导出（支持选择题）
├─ question-bank.md            方便打印与阅读的完整题解（135 题）
├─ favicon.ico                 兼容性图标
└─ README.md
```

## 修改题库

1. 编辑 `data/foreign-literature.json`；
2. 运行 `python tools/sync_data.py`，同步生成 `data/foreign-literature.js`；
3. 运行 `python tools/export_markdown.py`，重新生成 `question-bank.md`；
4. 刷新页面。

顶层包含 `meta`（标题、版本、来源 `sources` 等）、`periods`、`types`、`items`。题型 `types` 指定 `key / name / short / mode`（`choice` 或 `open`）。

**选择题字段示例**（`mode: "choice"`）：

```json
{
  "id": "ancient-k01",
  "period": "古希腊罗马",
  "periodKey": "ancient",
  "order": 1,
  "title": "古希腊神话的两大部分",
  "type": "文学常识选择题",
  "typeKey": "knowledge",
  "mode": "choice",
  "prompt": "古希腊神话在内容上主要分为哪两大部分？",
  "options": ["酒神祭歌和日神颂歌", "神的故事和英雄传说", "荷马史诗和赫西俄德的教谕诗", "创世神话和末世神话"],
  "answerKey": 1,
  "explanation": "希腊神话包括神的故事和英雄传说两大部分……",
  "keyPoints": [],
  "source": {
    "ppt": "第一讲 古希腊神话与史诗",
    "slides": [73],
    "coverage": "ppt",
    "note": "PPT P73明确列出两大部分，P149起为英雄传说。"
  }
}
```

**字段说明**

- `typeKey` 决定题型与答题方式：`knowledge`、`termChoice` 为选择题；`term`、`short`、`essay` 为主观题。
- 主观题（`mode: "open"`）使用 `prompt`、`keyPoints`、`answer`；`answer` 用空行分段，`【说明】` 开头的段落会显示为备注样式。
- `source.coverage` 为 `ppt`（有对应幻灯片页码）、`web`（网络来源补充）或 `textbook`（教材补充）。
- `source.refs` 可选，为 `[{ "label": "…", "url": "…" }]`，会在题目的出处下方显示为“参考来源”链接。
- 修改选择题选项后，请同时检查 `answerKey` 与 `explanation` 中出现的 A/B/C/D 字母指代。

## 键盘快捷键

| 场景 | 按键 | 作用 |
|---|---|---|
| 选择题（未作答） | `1`–`4` 或 `A`–`D` | 选择对应选项并立即判分 |
| 选择题（已作答） | `Enter` / `空格` / `→` | 进入下一题 |
| 主观题（未展开） | `空格` / `Enter` | 展开答案与要点 |
| 主观题（已展开） | `1` / `2` / `3` | 自评：没记住 / 有点模糊 / 掌握了 |
| 复习中 | `←` | 返回上一题 |
| 复习中（主观题已展开） | `→` | 下一题 |

带 `Ctrl / Alt / Meta` 的组合键不会触发作答。

## 来源与核对

### 课程 PPT

| PPT | 覆盖内容 | 主要页码 |
|---|---|---|
| 第一讲 古希腊神话与史诗 | 希腊神话、十二主神、特洛伊战争、荷马史诗、英雄传说与史诗定义 | P72—P265 |
| 第二讲 古希腊戏剧 | 酒神与戏剧起源、三大悲剧诗人、俄狄浦斯、美狄亚、阿里斯托芬、米南德 | P4—P104 |
| 古罗马文学 | 早期喜剧、黄金时代、维吉尔与《埃涅阿斯纪》、贺拉斯、奥维德、塞内加 | P14—P67；另有中世纪概览 P35、P43、P60 的补充 |
| 中世纪文学概览 | 教会文学、英雄史诗、骑士文学、城市文学、列那狐、市民戏剧 | P50—P187 |
| 文艺复兴人文主义（上） | 彼特拉克、薄伽丘、乔叟、拉伯雷、流浪汉小说、塞万提斯 | P2—P217 |
| 文艺复兴人文主义（下） | 莎士比亚十四行诗、喜剧、历史剧、四大悲剧 | P23—P256 |
| 17 世纪古典主义 | 巴洛克文学、清教徒文学、古典主义特征、三一律、高乃依、拉辛、莫里哀 | P27—P126 |
| 但丁与《神曲》 | PPT 未覆盖 | 见下 |

> 各题的实际页码范围以 `data/foreign-literature.json` 中 `source.slides` 为准。

### 网络来源（2026-12-24 访问并核对）

| 来源 | 用于核对的内容 |
|---|---|
| [Poetry Foundation · Dante Alighieri](https://www.poetryfoundation.org/poets/dante-alighieri) | 但丁生平、主要作品（《新生》《飨宴》《论俗语》《帝制论》《神曲》）、《神曲》三部结构 |
| [Stanford Encyclopedia of Philosophy · Dante](https://plato.stanford.edu/entries/dante/) | 《神曲》的创作年代、结构、维吉尔与贝阿特丽切的象征、四重意义与解释传统 |
| [Poets.org · Terza Rima](https://poets.org/glossary/terza-rima) | 三行韵句（terza rima）的定义、ABA BCB CDC 韵式及但丁创制之说 |
| [Georgetown University · Dante's Letter to Cangrande](https://faculty.georgetown.edu/jod/cangrande.english.html) | 《致斯卡拉大公书》中字面、寓言、道德、神秘四重意义的原文依据 |
| [Standard Ebooks · Molière, Tartuffe (Introductory Note)](https://standardebooks.org/ebooks/moliere/tartuffe/curtis-hidden-page/text/introduction) | 《伪君子》1664 年首演与 1669 年获准演出的相关年份 |

### 需要留意的地方

1. **但丁与《神曲》**：现有《中世纪文学概览》PPT 中没有但丁内容。v1 的论述题按通行外国文学教材整理（标注“教材补充”）；v2 新增的 7 道但丁选择题 / 名词解释选择题（`medieval-d01`—`d05`、`medieval-dt01`—`dt02`）依据上表网络来源整理，标注“网络补充”。请务必对照课堂笔记与指定教材。
2. **《伪君子》**：PPT P119—P125 有关结构、喜剧性的页面为图片，无文字可提取，答案结合 P117—P118 剧情与通行教材补充；1664 年首演、1669 年获准演出的相关年份另据 Standard Ebooks 导言核对。
3. **维吉尔与《埃涅阿斯纪》**：在原题单里列在“中世纪”下，但 PPT 内容实际在《古罗马文学》中。
4. **古典主义与人文主义关系、四大悲剧总论**：PPT 没有单独总论页，相关长题由各页观点归纳。
5. **答案性质**：全部内容为“依据 PPT 与公开来源整理”的复习答案，**不是老师下发的官方标准答案**，请以任课教师课堂讲授和指定教材为准。

## 后续计划

- [ ] 错题本 / 复习进度导出与导入（JSON）
- [ ] 基于遗忘曲线的间隔复习调度
- [ ] 图片、时间线等记忆辅助
- [ ] 扩充更多课程的题库（按本数据结构单独建站）

## 参与贡献

欢迎通过 Issue 指出错题、错别字或出处错误，也欢迎 PR 补充题目。提交时请尽量注明依据（PPT 页码 / 教材版本与页码 / 网络来源链接），方便核对。

## 使用声明

- 本项目仅用于**学习交流，不用于商业用途**。
- 题目与答案依据课程 PPT 与公开权威来源整理，**不是官方标准答案**，请以任课教师课堂讲授和指定教材为准。
- 课程 PPT 版权归任课教师与学校所有；本仓库只做要点归纳与题目化整理，不包含 PPT 原件与全文搬运。
- 若公开部署到互联网，建议只展示自编摘要、题目与索引；如老师或同学提出异议，请及时调整或下架相关内容。
