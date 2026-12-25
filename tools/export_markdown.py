# -*- coding: utf-8 -*-
"""把 JSON 题库导出为方便打印/阅读的 Markdown 版本（支持选择题与主观题）。

- data/foreign-literature.json      → question-bank.md
- data/contemporary-literature.json → question-bank-contemporary.md
"""
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data")
LETTERS = "ABCD"

SUBJECTS = [
    {
        "src": "foreign-literature.json",
        "dst": "question-bank.md",
    },
    {
        "src": "contemporary-literature.json",
        "dst": "question-bank-contemporary.md",
    },
]


def export(cfg):
    src = os.path.join(DATA, cfg["src"])
    dst = os.path.join(ROOT, cfg["dst"])
    if not os.path.exists(src):
        print("skip (missing):", src)
        return
    with open(src, "r", encoding="utf-8") as f:
        data = json.load(f)

    lines = []
    meta = data.get("meta", {})
    lines.append("# " + meta.get("title", "文学复习题库"))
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

    periods = data.get("periods", [])
    if periods:
        lines.append("**阶段分布：** " + " · ".join(
            f"{p['name']} {sum(1 for it in items if it.get('periodKey') == p['key'])} 题"
            for p in periods
        ))
        lines.append("")

    exams = data.get("mockExams", [])
    if exams:
        lines.append("**模拟试卷：** 下列编号对应正文题号。每卷作答 19 题，用时与选做方式仅供练习参考。")
        lines.append("")
        orders = {it["id"]: it["order"] for it in items}
        for ex in exams:
            lines.append(f"**{ex['title']}**（{ex['duration']}）")
            lines.append("")
            for sec in ex.get("sections", []):
                numbers = "、".join(f"{orders[key]:02d}" for key in sec["ids"])
                lines.append(f"- {sec['label']}（{sec['rule']}）：{numbers}")
            lines.append("")
    lines.append("---")
    lines.append("")

    focuses = {t["name"]: t["focus"] for p in periods for t in p["topics"]}
    current_period = current_topic = None
    for it in items:
        if it["period"] != current_period:
            current_period = it["period"]
            lines.append(f"## {current_period}")
            lines.append("")
        if current_topic != it["topic"]:
            current_topic = it["topic"]
            lines.extend([f"### {current_topic}", "", "> " + focuses[current_topic], ""])
        lines.append(f"#### {it['order']:02d}. {it['title']}（{it.get('type', '')}）")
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
        lines.append(f"**{s['kind']}：** {s['work']}")
        lines.append("")
        if s.get("note"):
            lines.append(f"> {s['note']}")
            lines.append("")
        if s.get("refs"):
            refs = "；".join(f"[{r.get('label', r.get('url', ''))}]({r.get('url', '')})" for r in s["refs"])
            lines.append(f"> 延伸阅读：{refs}")
            lines.append("")
        lines.append("---")
        lines.append("")

    if meta.get("sources"):
        lines.extend(["## 延伸阅读", ""])
        for s in meta["sources"]:
            lines.append(f"- [{s['title']}]({s['url']})：{s['usedFor']}")
    with open(dst, "w", encoding="utf-8") as f:
        f.write("\n".join(lines).rstrip() + "\n")
    print("exported:", os.path.basename(dst), "items:", len(items))


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    for cfg in SUBJECTS:
        export(cfg)
