# -*- coding: utf-8 -*-
"""核对所有已登记模块的结构、字段、来源、模拟卷与 Markdown 导出一致性。

用法：python tools/check_banks.py

校验规则由通用规则和各模块自带的 checks 组成。checks 可省略；省略时只检查通用结构，
不强制题量、专题数、来源类型或模拟卷配比。
"""
import json
import re
import sys
from collections import Counter
from urllib.parse import urlsplit

from module_lib import (
    ModuleError,
    markdown_name,
    module_records,
    read_text,
    render_markdown,
    unregistered_module_dirs,
)

TYPES = ["knowledge", "termChoice", "term", "short", "essay"]
SOURCE_FIELDS = {"kind", "work", "note", "refs"}
CHECK_FIELDS = {"typeCounts", "periodCounts", "topicCount", "sourceKinds", "markdown", "mockExams"}
LOCATORS = re.compile(
    r"教材|教科书|主编|编者|课件|幻灯片|讲义|课堂笔记|课堂|PPT|"
    r"第\s*[\d一二三四五六七八九十百]+\s*页|(?<![a-z])P\s*\d+",
    re.I,
)
REQUIRED_CONFIG = [
    "key", "label", "brandTitle", "brandSub", "pageTitle", "footerBrand", "footerNote",
    "storageKey", "typeSectionDesc", "periodSectionTitle", "periodSectionDesc",
    "heroCardMeta", "hero", "about",
]
REQUIRED_HERO = ["eyebrow", "line1", "accent", "ghost", "lead"]
REQUIRED_ABOUT = [
    "title", "intro", "howTo", "progressNote", "scopeIntro", "sourcesTitle",
    "sourcesIntro", "sourcesNote", "disclaimer", "tips",
]


def require(cond, where, message):
    if not cond:
        raise ModuleError(f"{where}: {message}")


def check_module(record, strict_markdown=True):
    data = record["data"]
    config, bank, checks = data["config"], data["bank"], data.get("checks") or {}
    where = record["rel"]
    key = config.get("key")

    for field in REQUIRED_CONFIG:
        require(isinstance(config.get(field), (str, dict)) and config.get(field), where, f"config 缺少 {field}")
    for field in ["label", "brandTitle", "brandSub", "pageTitle", "footerBrand", "footerNote", "storageKey"]:
        require(isinstance(config[field], str) and config[field].strip(), where, f"config.{field} 必须是非空字符串")
    require(re.fullmatch(r"[a-z0-9][a-z0-9-]*", str(key or "")), where, "config.key 只能使用小写字母、数字和连字符")
    if not key.startswith("zhangju-"):
        require(not config["storageKey"].startswith("zhangju-literature"), where, "storageKey 需使用课程专属键")
    require(isinstance(config["storageKey"], str) and config["storageKey"] != "zhangju-active-subject", where, "storageKey 不能占用当前科目键")
    for field in REQUIRED_HERO:
        require(isinstance(config["hero"].get(field), str) and config["hero"][field].strip(), where, f"config.hero 缺少 {field}")
    about = config["about"]
    for field in REQUIRED_ABOUT:
        value = about.get(field)
        require(bool(value) if not isinstance(value, list) else len(value) > 0, where, f"config.about 缺少 {field}")
    for step in about.get("howTo", []):
        require(isinstance(step, dict) and step.get("strong") and step.get("text"), where, "about.howTo 每项需包含 strong 与 text")
    theme = config.get("theme", {})
    require(isinstance(theme, dict), where, "config.theme 必须是对象")
    for prop, value in theme.items():
        require(re.fullmatch(r"--[a-z0-9-]+", prop) and isinstance(value, str) and value.strip(), where, f"config.theme 变量不合法：{prop}")
    if "ui" in config:
        require(isinstance(config["ui"], dict) and all(isinstance(v, str) for v in config["ui"].values()), where, "config.ui 必须是字符串字典")

    require(set(checks) <= CHECK_FIELDS, where, f"checks 含未识别字段：{', '.join(sorted(set(checks) - CHECK_FIELDS))}")
    if "markdown" in checks:
        require(re.fullmatch(r"[A-Za-z0-9._-]+\.md", checks["markdown"]), where, "checks.markdown 必须是当前模块目录下的 .md 文件名")

    blob = json.dumps(data, ensure_ascii=False)
    require(not LOCATORS.search(blob), where, "模块内容出现了课堂、课件、教材页码或编者等禁用信息")

    meta = bank.get("meta")
    require(isinstance(meta, dict), where, "bank.meta 必须是对象")
    for field in ["title", "subtitle", "version", "description", "updated"]:
        require(isinstance(meta.get(field), str) and meta[field].strip(), where, f"bank.meta 缺少 {field}")
    rows = bank.get("items")
    require(isinstance(rows, list) and rows, where, "bank.items 不能为空")
    types = bank.get("types")
    require(isinstance(types, list) and [t.get("key") for t in types] == TYPES, where, "bank.types 必须依次包含五类题型")
    for t in types:
        require(t.get("name") and t.get("short") is not None and t.get("mode") in {"choice", "open"}, where, "bank.types 每项需有 name、short 和 mode")
    require([t["mode"] for t in types] == ["choice", "choice", "open", "open", "open"], where, "题型 mode 应为 choice、choice、open、open、open")
    type_map = {t["key"]: t for t in types}
    type_names = {t["key"]: t["name"] for t in types}
    type_order = {key: i for i, key in enumerate(TYPES)}

    periods = bank.get("periods")
    require(isinstance(periods, list) and periods, where, "bank.periods 不能为空")
    period_keys = [p.get("key") for p in periods]
    require(len(set(period_keys)) == len(period_keys) and all(re.fullmatch(r"[a-z0-9][a-z0-9-]*", str(k)) for k in period_keys), where, "period.key 必须唯一且为小写字母、数字或连字符")
    groups = []
    topic_names = []
    period_map = {}
    for index, period in enumerate(periods):
        require(isinstance(period.get("name"), str) and period["name"].strip(), where, "每个阶段需有 name")
        require(isinstance(period.get("topics"), list) and period["topics"], where, f"阶段 {period['key']} 至少需要一个专题")
        period_map[period["key"]] = period
        for topic in period["topics"]:
            require(isinstance(topic.get("name"), str) and topic["name"].strip(), where, f"阶段 {period['key']} 的专题需有 name")
            require(isinstance(topic.get("focus"), str) and topic["focus"].strip(), where, f"专题「{topic['name']}」需有 focus")
            groups.append((period["key"], topic["name"]))
            topic_names.append(topic["name"])

    require(len(groups) == len(set(groups)), where, "同一阶段内专题名不能重复")
    require(len(topic_names) == len(set(topic_names)), where, "专题名应在全模块内唯一")
    require(len({p["name"] for p in periods}) == len(periods), where, "阶段 name 不能重复")
    require(len({i for i in range(len(rows))}) == len(rows), where, "题库条目读取异常")
    require(len({row.get("id") for row in rows}) == len(rows), where, "题目 id 不能重复")
    require(meta.get("count") == len(rows), where, "meta.count 与题目数量不一致")
    require(len({row.get("prompt") for row in rows}) == len(rows), where, "题干 prompt 不能重复")
    require(len({row.get("title") for row in rows}) == len(rows), where, "题目标题 title 不能重复")

    sources = meta.get("sources", [])
    require(isinstance(sources, list), where, "meta.sources 必须是数组")
    urls = {}
    for source in sources:
        require(isinstance(source, dict) and set(source) == {"title", "url", "usedFor", "accessed"}, where, "meta.sources 每项需包含 title、url、usedFor、accessed")
        require(urlsplit(source["url"]).scheme == "https" and source["url"] not in urls, where, f"来源链接须为不重复的 https：{source.get('url')}")
        require(source["title"].strip() and source["usedFor"].strip(), where, "meta.sources 标题和用途不能为空")
        urls[source["url"]] = source["title"]

    allowed_kinds = set(checks["sourceKinds"]) if "sourceKinds" in checks else None
    if "sourceKinds" in checks:
        require(isinstance(checks["sourceKinds"], list) and checks["sourceKinds"] and all(isinstance(k, str) and k.strip() for k in checks["sourceKinds"]), where, "checks.sourceKinds 必须是非空字符串数组")

    used_urls = set()
    previous = (-1, -1)
    counts = Counter()
    period_counts = []
    for n, row in enumerate(rows, 1):
        rid = row.get("id", f"#{n}")
        require(isinstance(row.get("id"), str) and re.fullmatch(r"[a-z0-9][a-z0-9-]*", row["id"]), where, f"第 {n} 题 id 不合法")
        require(row.get("order") == n, rid, "order 必须从 1 开始连续递增")
        require(row.get("periodKey") in period_map, rid, "periodKey 不在 periods 中")
        period = period_map[row["periodKey"]]
        short_period = re.sub(r"^[一二三四五六七八九十]+、", "", period["name"])
        require(row.get("period") in {period["name"], short_period}, rid, "period 与阶段 name 不一致")
        require(row.get("topic") in [t["name"] for t in period["topics"]], rid, "topic 不属于该阶段")
        require((row["periodKey"], row["topic"]) in groups, rid, "阶段与专题组合不存在")
        require(row.get("typeKey") in type_map, rid, "typeKey 不在 types 中")
        require(row.get("type") == type_names[row["typeKey"]], rid, "type 与题型 name 不一致")
        require(row.get("mode") == type_map[row["typeKey"]]["mode"], rid, "mode 与题型不一致")
        require(isinstance(row.get("title"), str) and row["title"].strip(), rid, "title 不能为空")
        require(isinstance(row.get("prompt"), str) and row["prompt"].strip(), rid, "prompt 不能为空")
        order = (groups.index((row["periodKey"], row["topic"])), type_order[row["typeKey"]])
        require(order >= previous, rid, "题目须按专题顺序、再按题型顺序排列")
        previous = order
        counts[row["typeKey"]] += 1

        src = row.get("source")
        require(isinstance(src, dict) and set(src) <= SOURCE_FIELDS and {"kind", "work", "note"} <= set(src), rid, "source 需包含 kind、work、note，可选 refs")
        require(isinstance(src["kind"], str) and src["kind"].strip(), rid, "source.kind 不能为空")
        if allowed_kinds is not None:
            require(src["kind"] in allowed_kinds, rid, f"source.kind「{src['kind']}」不在 checks.sourceKinds 中")
        require(isinstance(src["work"], str) and src["work"].strip() and isinstance(src["note"], str) and src["note"].strip(), rid, "source.work 与 source.note 不能为空")
        refs = src.get("refs", [])
        require(isinstance(refs, list), rid, "source.refs 必须是数组")
        for ref in refs:
            require(isinstance(ref, dict) and set(ref) == {"label", "url"}, rid, "source.refs 每项需包含 label 和 url")
            require(ref["url"] in urls, rid, f"引用的来源未登记在 meta.sources：{ref['url']}")
            require(ref["label"] == urls[ref["url"]], rid, "refs.label 应与 meta.sources 的 title 一致")
            used_urls.add(ref["url"])

        if row["mode"] == "choice":
            options = row.get("options")
            require(isinstance(options, list) and len(options) == 4, rid, "选择题必须有四个选项")
            require(all(isinstance(v, str) and v.strip() for v in options) and len(set(options)) == 4, rid, "选择题选项不能为空或重复")
            require(type(row.get("answerKey")) is int and 0 <= row["answerKey"] < 4, rid, "answerKey 必须是 0–3 的整数")
            require(isinstance(row.get("explanation"), str) and row["explanation"].strip(), rid, "选择题需有解析")
            require(options[row["answerKey"]] not in row["prompt"], rid, "正确选项原文不能出现在题干中")
            require(row.get("keyPoints", []) == [] and row.get("answer", "") == "", rid, "选择题不需要 keyPoints 与 answer")
        else:
            require(isinstance(row.get("answer"), str) and row["answer"].strip(), rid, "主观题需有参考答案")
            points = row.get("keyPoints")
            require(isinstance(points, list) and points and all(isinstance(k, str) and k.strip() for k in points), rid, "主观题需有非空 keyPoints")
            require(row.get("options", []) == [] and row.get("explanation", "") == "", rid, "主观题不需要 options 与 explanation")
            require(row.get("answerKey") is None, rid, "主观题不应有 answerKey")

    require(used_urls == set(urls), where, "meta.sources 中存在未被任何题目 refs 使用的来源")
    require(list(dict.fromkeys((r["periodKey"], r["topic"]) for r in rows)) == groups, where, "每个专题都必须至少有一题，且首题顺序须与 periods 中专题顺序一致")

    period_counts = [sum(1 for r in rows if r["periodKey"] == p["key"]) for p in periods]
    if "typeCounts" in checks:
        require(dict(counts) == checks["typeCounts"], where, f"题型数量与 checks.typeCounts 不一致：实际 {dict(counts)}")
        require(set(checks["typeCounts"]) == set(TYPES), where, "checks.typeCounts 必须列出五种题型")
    if "periodCounts" in checks:
        require(period_counts == checks["periodCounts"], where, f"阶段题量与 checks.periodCounts 不一致：实际 {period_counts}")
    if "topicCount" in checks:
        require(len(groups) == checks["topicCount"], where, f"专题数与 checks.topicCount 不一致：实际 {len(groups)}")

    exams = bank.get("mockExams", [])
    require(isinstance(exams, list), where, "bank.mockExams 必须是数组")
    rules = checks.get("mockExams")
    if rules is not None:
        require(isinstance(rules, dict), where, "checks.mockExams 必须是对象")
        require(set(rules) <= {"count", "sectionTypes", "sectionSizes", "choose", "choiceDistinctPeriods", "uniqueAcrossExams", "assignedTotal"}, where, "checks.mockExams 含未识别字段")
    if rules and "count" in rules:
        require(len(exams) == rules["count"], where, f"模拟卷数量应为 {rules['count']}，实际 {len(exams)}")
    if exams:
        require(len({ex.get("id") for ex in exams}) == len(exams), where, "模拟卷 id 不能重复")
        row_map = {r["id"]: r for r in rows}
        seen_assigned = set()
        for ex in exams:
            for field in ["id", "short", "title", "subtitle", "duration", "intro", "sections"]:
                require(bool(ex.get(field)), where, f"模拟卷 {ex.get('id')} 缺少 {field}")
            sections = ex["sections"]
            if rules:
                if "sectionTypes" in rules:
                    require([s.get("typeKey") for s in sections] == rules["sectionTypes"], where, f"{ex['id']} 的题型顺序不符合 checks.mockExams.sectionTypes")
                if "sectionSizes" in rules:
                    require([len(s.get("ids", [])) for s in sections] == rules["sectionSizes"], where, f"{ex['id']} 的各题量不符合 checks.mockExams.sectionSizes")
                if "choose" in rules:
                    require([s.get("choose") for s in sections] == rules["choose"], where, f"{ex['id']} 的选做设置不符合 checks.mockExams.choose")
                if "choiceDistinctPeriods" in rules:
                    choice_sec = next((s for s in sections if s.get("typeKey") == "choice"), None)
                    require(choice_sec is not None, where, "缺少选择题部分")
                    require(len({row_map[k]["periodKey"] for k in choice_sec["ids"]}) == rules["choiceDistinctPeriods"], where, f"{ex['id']} 的选择题应覆盖 {rules['choiceDistinctPeriods']} 个不同阶段")
            for sec in sections:
                require(isinstance(sec.get("ids"), list) and sec["ids"], where, f"{ex['id']} 的每个部分都要有题目")
                for field in ["title", "label", "rule"]:
                    require(bool(sec.get(field)), where, f"{ex['id']} 的部分缺少 {field}")
                choose = sec.get("choose")
                require(choose is None or (type(choose) is int and 0 < choose <= len(sec["ids"])), where, f"{ex['id']} 的 choose 不合法")
                for item_id in sec["ids"]:
                    require(item_id in row_map, where, f"{ex['id']} 引用了不存在的题目 {item_id}")
                    item = row_map[item_id]
                    expected = "choice" if item["mode"] == "choice" else item["typeKey"]
                    require(expected == sec["typeKey"], where, f"{ex['id']} 中 {item_id} 与部分题型 {sec['typeKey']} 不符")
                    if rules and rules.get("uniqueAcrossExams"):
                        require(item_id not in seen_assigned, where, f"模拟卷之间重复使用题目 {item_id}")
                    seen_assigned.add(item_id)
        if rules and "assignedTotal" in rules:
            require(len(seen_assigned) == rules["assignedTotal"], where, f"模拟卷覆盖题目数应为 {rules['assignedTotal']}，实际 {len(seen_assigned)}")

    md_path = record["dir"] / markdown_name(record)
    require(md_path.is_file(), where, f"缺少 Markdown 题库：{md_path.name}，请运行 python tools/export_markdown.py")
    md = read_text(md_path)
    require(not LOCATORS.search(md), where, "Markdown 题库出现了课堂、课件、教材页码或编者等禁用信息")
    if strict_markdown:
        expected_md = render_markdown(data)
        require(md == expected_md, where, "Markdown 与模块题库不一致，请运行 python tools/export_markdown.py")
    headings = re.findall(r"^### (.+)$", md, re.M)
    require(headings == [name for _, name in groups], where, "Markdown 的专题标题与题库不一致")
    require(len(re.findall(r"^#### ", md, re.M)) == len(rows), where, "Markdown 的题目数量与题库不一致")
    for row in rows:
        require(row["prompt"] in md and row["source"]["work"] in md and row["source"]["note"] in md, row["id"], "Markdown 中缺少题干或来源说明")
    for source in sources:
        require(f"[{source['title']}]({source['url']})" in md, where, "Markdown 的延伸阅读与 meta.sources 不一致")

    label = "template" if record["origin"] == "template" else record["key"]
    print(
        f"{label}: {len(rows)} questions, {len(groups)} topics, {len(periods)} periods, "
        f"{len(urls)} sources, {len(exams)} mock papers, OK"
    )
    return {row["id"] for row in rows}


def main():
    unregistered = unregistered_module_dirs()
    require(
        not unregistered,
        "modules/",
        "发现尚未登记到 modules/manifest.js 的模块目录："
        + "、".join(f"modules/{name}/" for name in unregistered)
        + "。请在 manifest.js 的路径数组中登记，或暂时移出该目录。",
    )
    records = module_records(include_template=True)
    all_ids = set()
    for record in records:
        ids = check_module(record, strict_markdown=True)
        if record["origin"] == "manifest":
            overlap = all_ids & ids
            require(not overlap, record["rel"], f"题目 id 与其他模块重复：{sorted(overlap)[:3]}")
            all_ids |= ids
    print(f"all {sum(1 for r in records if r['origin'] == 'manifest')} registered module(s) passed; template included")


if __name__ == "__main__":
    try:
        sys.stdout.reconfigure(encoding="utf-8")
        main()
    except ModuleError as exc:
        print("ERROR:", exc, file=sys.stderr)
        sys.exit(1)
