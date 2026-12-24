# -*- coding: utf-8 -*-
"""把 JSON 题库导出为方便打印/阅读的 Markdown 版本（支持选择题与主观题）。"""
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = os.path.join(ROOT, "data", "foreign-literature.json")
dst = os.path.join(ROOT, "question-bank.md")
LETTERS = "ABCD"

with open(src, "r", encoding="utf-8") as f:
    data = json.load(f)

lines = []
meta = data.get("meta", {})
lines.append("# " + meta.get("title", "外国文学复习题库"))
lines.append("")
if meta.get("subtitle"):
    lines.append("> " + meta["subtitle"])
lines.append("")
if meta.get("description"):
    lines.append(meta["description"])
lines.append("")

items = data.get("items", [])
types = data.get("types", [])
if types:
    counts = {}
    for it in items:
        counts[it.get("typeKey")] = counts.get(it.get("typeKey"), 0) + 1
    lines.append("**题型分布：** " + " · ".join(
        f"{t['name']} {counts.get(t['key'], 0)} 题" for t in types
    ) + f"（共 {len(items)} 题）")
    lines.append("")
sources = meta.get("sources", [])
if sources:
    lines.append("**网络核对来源：**")
    lines.append("")
    for s in sources:
        lines.append(f"- [{s.get('title', s.get('url', ''))}]({s.get('url', '')}) —— {s.get('usedFor', '')}（访问日期：{s.get('accessed', '')}）")
    lines.append("")
lines.append("---")
lines.append("")

current_period = None
for it in items:
    if it["period"] != current_period:
        current_period = it["period"]
        lines.append(f"## {current_period}")
        lines.append("")
    lines.append(f"### {it['order']:02d}. {it['title']}（{it.get('type', '')}）")
    lines.append("")
    lines.append(f"**题目：** {it['prompt']}")
    lines.append("")
    if it.get("mode") == "choice":
        for i, opt in enumerate(it.get("options", [])):
            lines.append(f"- {LETTERS[i]}. {opt}")
        lines.append("")
        if isinstance(it.get("answerKey"), int):
            lines.append(f"**答案：** {LETTERS[it['answerKey']]}")
            lines.append("")
        if it.get("explanation"):
            lines.append("**解析：**")
            lines.append("")
            for para in it["explanation"].split("\n\n"):
                lines.append(para.strip())
                lines.append("")
    else:
        if it.get("keyPoints"):
            lines.append("**记忆要点：** " + "；".join(it["keyPoints"]))
            lines.append("")
        lines.append("**参考答案：**")
        lines.append("")
        for para in it.get("answer", "").split("\n\n"):
            lines.append(para.strip())
            lines.append("")
    s = it.get("source", {})
    src_line = f"**出处：** {s.get('ppt', '课程 PPT')}"
    if s.get("slides"):
        src_line += " · " + "、".join("P" + str(n) for n in s["slides"])
    lines.append(src_line)
    lines.append("")
    if s.get("note"):
        lines.append(f"> 备注：{s['note']}")
        lines.append("")
    if s.get("refs"):
        refs = "；".join(f"[{r.get('label', r.get('url', ''))}]({r.get('url', '')})" for r in s["refs"])
        lines.append(f"> 参考来源：{refs}")
        lines.append("")
    lines.append("---")
    lines.append("")

with open(dst, "w", encoding="utf-8") as f:
    f.write("\n".join(lines).rstrip() + "\n")

print("exported:", dst, "items:", len(items))
