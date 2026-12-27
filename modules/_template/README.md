# 新课程模板

这个文件夹不会被网站自动加载，仅作为复制起点。新增一门课只需要四步：

1. **复制文件夹**：把 `modules/_template/` 复制为 `modules/<key>/`。`<key>` 只用小写字母、数字和连字符，例如 `modern-history`。
2. **修改模块脚本**：打开新目录里的 `module.js`，把 `config.key` 改成目录名 `<key>`，把 `config.storageKey` 改成不会与其他课程重复的新键（建议 `zhangju-<key>-v1`）。再按注释之外的结构替换 `label`、页面文案、`theme`、`bank` 内容；`checks` 可以整段删除，也可以按实际题量重写。
3. **登记模块**：打开 `modules/manifest.js`，在路径数组里加一行 `"modules/<key>/module.js"`。数组顺序就是顶部课程按钮的顺序。不要把 `_template` 登记进去。
4. **检查并上传**：可选地运行 `python tools/export_markdown.py` 和 `python tools/check_banks.py` 导出一份 Markdown 并检查结构；不运行也能直接通过 GitHub 网页上传。上传时保留 `assets/`、`modules/`、`index.html` 等原有目录结构。

## 模块里有什么

- `config`：页面文案、顶部按钮名、主题配色（可选 `theme` CSS 变量）、`storageKey` 等。首页和说明页里的 `{total}`、`{types}`、`{periods}`、`{topics}`、`{exams}` 会自动替换成实际数量。
- `bank.meta`：题库标题、版本、更新日期、题量 `count` 与 `sources` 列表。`sources` 的每一项包含 `title`、`url`、`usedFor`、`accessed`，其中链接必须是 `https`，而且每一项都要被至少一道题的 `refs` 引用。
- `bank.periods`：阶段（章节）和专题。每个阶段有唯一的 `key`（小写字母、数字、连字符）和 `name`，`topics` 中每个专题有 `name` 与一句 `focus` 导读。
- `bank.types`：固定五类题型，键名与顺序为 `knowledge`、`termChoice`、`term`、`short`、`essay`；类型名称可以按学科调整，但 `name`、`short`、`mode` 要保留。
- `bank.items`：题目列表。`order` 从 1 连续编号；同一专题内按上述五类题型的顺序排列，专题和阶段按 `periods` 的顺序出现。选择题有四个互不相同的选项、`answerKey`（0–3）和 `explanation`；主观题有 `keyPoints`、`answer`，不需要选项。
- `source`：写在每道题上，包含 `kind`（知识类别，可自定义）、`work`（文献、观点或知识解释的名称）、`note`（知识解释）和可选的 `refs`（延伸阅读，`label` 必须与 `meta.sources` 的 `title` 完全一致）。不要把页码、课堂出处或内部资料写进 `source`。
- `theme`（可选）：把 CSS 变量写到 `config.theme`，例如 `--green`、`--terracotta`、`--gold`、`--bg`、`--paper`、`--hero-1`、`--hero-2`、`--hero-3` 等，网站切换到该课程时会自动套用。可以复制 `modules/linguistics/module.js` 里的 `theme` 再改颜色。
- `checks`（可选）：给 `tools/check_banks.py` 的预期值，如各题型题量、各阶段题量、专题数、来源类别和 Markdown 文件名。不写则只检查通用结构。

## 不需要写代码的部分

题库页、待复习、自评、进度存储、学科切换、搜索筛选、模拟卷展示和说明页都由 `assets/app.js` 统一处理。只改 `module.js` 和 `manifest.js` 即可新增课程，不需要运行构建脚本。如果课程没有模拟卷，不写 `mockExams`，导航里的“模拟卷”会自动隐藏。

## 内容边界

只上传自己整理的文字题库与公开、可引用来源。原始教学文档、扫描件、内部资料、学生作业等不要放进公开仓库或上传包。题目与参考答案仅供学习交流，禁止商用。
