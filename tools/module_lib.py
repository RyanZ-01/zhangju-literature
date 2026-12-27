# -*- coding: utf-8 -*-
"""模块发现、读取与 Markdown 生成的共用工具（仅依赖 Python 3 标准库）。

运行时数据只有一个来源：modules/<key>/module.js。
它把一个对象登记进 window.ZHANGJU_MODULES：
    (window.ZHANGJU_MODULES = window.ZHANGJU_MODULES || []).push({...});
对象包含 config（页面文案与外观）、bank（题库）以及可选的 checks（校验预期）。
"""
from __future__ import annotations

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MODULES_DIR = ROOT / "modules"
MANIFEST = MODULES_DIR / "manifest.js"
WRAP_PREFIX = "(window.ZHANGJU_MODULES = window.ZHANGJU_MODULES || []).push("
WRAP_SUFFIX = ");"
LETTERS = "ABCD"


class ModuleError(Exception):
    """模块格式或配置错误。"""


def read_text(path: Path) -> str:
    return path.read_text(encoding="utf-8-sig")


def write_text(path: Path, text: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8", newline="\n") as fh:
        fh.write(text)


def read_manifest() -> list[str]:
    """读取 modules/manifest.js 中登记的模块脚本路径。"""
    if not MANIFEST.is_file():
        raise ModuleError("缺少 modules/manifest.js")
    text = read_text(MANIFEST)
    match = re.search(r"window\.ZHANGJU_MODULE_PATHS\s*=\s*(\[.*?\])\s*;", text, re.S)
    if not match:
        raise ModuleError("modules/manifest.js 必须写成 window.ZHANGJU_MODULE_PATHS = [ ... ];")
    try:
        paths = json.loads(match.group(1))
    except json.JSONDecodeError as exc:
        raise ModuleError(f"modules/manifest.js 的路径数组不是合法 JSON：{exc}") from exc
    if not isinstance(paths, list) or not all(isinstance(p, str) and p.strip() for p in paths):
        raise ModuleError("window.ZHANGJU_MODULE_PATHS 必须是非空字符串组成的数组")
    if len(set(paths)) != len(paths):
        raise ModuleError("manifest.js 中存在重复的模块路径")
    resolved = []
    for rel in paths:
        posix = Path(rel).as_posix()
        if rel != posix or rel.startswith("/") or ".." in Path(rel).parts:
            raise ModuleError(f"模块路径必须是由模块目录出发的相对路径（使用 /）：{rel}")
        parts = Path(rel).parts
        if len(parts) != 3 or parts[0] != "modules" or parts[2] != "module.js":
            raise ModuleError(f"模块脚本应放在 modules/<key>/module.js：{rel}")
        target = (ROOT / rel).resolve()
        if not target.is_file():
            raise ModuleError(f"manifest.js 登记的模块脚本不存在：{rel}")
        resolved.append(rel)
    if not resolved:
        raise ModuleError("manifest.js 中还没有登记任何模块")
    return resolved


def encode_module(data: dict) -> str:
    return WRAP_PREFIX + json.dumps(data, ensure_ascii=False, indent=2) + WRAP_SUFFIX + "\n"


def decode_module(text: str, source: str = "module.js") -> dict:
    start = text.find(WRAP_PREFIX)
    end = text.rfind(WRAP_SUFFIX)
    if start < 0 or end < 0 or end <= start + len(WRAP_PREFIX):
        raise ModuleError(f"{source} 必须使用 window.ZHANGJU_MODULES 登记对象")
    payload = text[start + len(WRAP_PREFIX):end].strip()
    try:
        data = json.loads(payload)
    except json.JSONDecodeError as exc:
        raise ModuleError(f"{source} 中的 JSON 无法解析：{exc}") from exc
    if not isinstance(data, dict):
        raise ModuleError(f"{source} 登记的内容必须是对象")
    extra = set(data) - {"config", "bank", "checks"}
    if extra:
        raise ModuleError(f"{source} 含有未识别的顶层字段：{', '.join(sorted(extra))}")
    if not isinstance(data.get("config"), dict) or not isinstance(data.get("bank"), dict):
        raise ModuleError(f"{source} 必须包含 config 和 bank 两个对象")
    if "checks" in data and data["checks"] is not None and not isinstance(data["checks"], dict):
        raise ModuleError(f"{source} 的 checks 必须是对象或 null")
    return data


def module_records(include_template: bool = False) -> list[dict]:
    """返回已登记模块；可选附上不登记的 modules/_template。"""
    records = []
    sources = [("manifest", rel) for rel in read_manifest()]
    if include_template and (MODULES_DIR / "_template" / "module.js").is_file():
        sources.append(("template", "modules/_template/module.js"))
    for origin, rel in sources:
        path = ROOT / rel
        data = decode_module(read_text(path), rel)
        key = str(data["config"].get("key", ""))
        folder = Path(rel).parent.name
        if origin == "manifest" and key != folder:
            raise ModuleError(f"{rel}：config.key（{key!r}）应与目录名（{folder!r}）一致")
        records.append({"origin": origin, "rel": rel, "dir": path.parent, "key": key, "data": data})
    check_unique_keys([r["key"] for r in records if r["origin"] == "manifest"])
    return records


def unregistered_module_dirs() -> list[str]:
    """列出 modules/ 下已有 module.js、但尚未登记到 manifest.js 的课程目录。"""
    registered = {Path(rel).parent.name for rel in read_manifest()}
    if not MODULES_DIR.is_dir():
        return []
    return sorted(
        path.name
        for path in MODULES_DIR.iterdir()
        if path.is_dir()
        and path.name not in registered
        and path.name != "_template"
        and (path / "module.js").is_file()
    )


def check_unique_keys(keys: list[str]) -> None:
    seen = set()
    for key in keys:
        if not re.fullmatch(r"[a-z0-9][a-z0-9-]*", key or ""):
            raise ModuleError(f"模块 key 只能由小写字母、数字和连字符组成：{key!r}")
        if key in seen:
            raise ModuleError(f"manifest.js 中存在重复的模块 key：{key}")
        seen.add(key)


def markdown_name(record: dict) -> str:
    checks = record["data"].get("checks") or {}
    return checks.get("markdown") or "question-bank.md"


def render_markdown(data: dict) -> str:
    """把模块题库导出为方便打印和阅读的 Markdown。"""
    bank = data["bank"]
    meta = bank.get("meta", {})
    lines = ["# " + meta.get("title", "复习题库"), ""]
    if meta.get("subtitle"):
        lines += ["> " + meta["subtitle"], ""]
    if meta.get("description"):
        lines += [meta["description"], ""]

    items = bank.get("items", [])
    types = bank.get("types", [])
    if types:
        counts = {}
        for it in items:
            counts[it.get("typeKey")] = counts.get(it.get("typeKey"), 0) + 1
        lines.append(
            "**题型分布：** "
            + " · ".join(f"{t['name']} {counts.get(t['key'], 0)} 题" for t in types)
            + f"（共 {len(items)} 题）"
        )
        lines.append("")

    periods = bank.get("periods", [])
    if periods:
        lines.append(
            "**阶段分布：** "
            + " · ".join(
                f"{p['name']} {sum(1 for it in items if it.get('periodKey') == p['key'])} 题" for p in periods
            )
        )
        lines.append("")

    exams = bank.get("mockExams", [])
    if exams:
        lines += ["**模拟试卷：** 下列编号对应正文题号。用时与选做方式仅供练习参考。", ""]
        orders = {it["id"]: it["order"] for it in items}
        for ex in exams:
            lines += [f"**{ex['title']}**（{ex.get('duration', '')}）", ""]
            for sec in ex.get("sections", []):
                numbers = "、".join(f"{orders[key]:02d}" for key in sec["ids"])
                lines.append(f"- {sec['label']}（{sec['rule']}）：{numbers}")
            lines.append("")
    lines += ["---", ""]

    focuses = {t["name"]: t["focus"] for p in periods for t in p["topics"]}
    current_period = current_topic = None
    for it in items:
        if it["period"] != current_period:
            current_period = it["period"]
            lines += [f"## {current_period}", ""]
        if current_topic != it["topic"]:
            current_topic = it["topic"]
            lines += [f"### {current_topic}", "", "> " + focuses[current_topic], ""]
        lines += [f"#### {it['order']:02d}. {it['title']}（{it.get('type', '')}）", ""]
        lines += [f"**题目：** {it['prompt']}", ""]
        if it.get("mode") == "choice":
            for i, opt in enumerate(it.get("options", [])):
                lines.append(f"- {LETTERS[i]}. {opt}")
            lines.append("")
            if isinstance(it.get("answerKey"), int):
                lines += [f"**答案：** {LETTERS[it['answerKey']]}", ""]
            if it.get("explanation"):
                lines += ["**解析：**", ""]
                for para in it["explanation"].split("\n\n"):
                    lines += [para.strip(), ""]
        else:
            if it.get("keyPoints"):
                lines += ["**记忆要点：** " + "；".join(it["keyPoints"]), ""]
            lines += ["**参考答案：**", ""]
            for para in it.get("answer", "").split("\n\n"):
                lines += [para.strip(), ""]
        s = it.get("source", {})
        lines += [f"**{s['kind']}：** {s['work']}", ""]
        if s.get("note"):
            lines += [f"> {s['note']}", ""]
        if s.get("refs"):
            refs = "；".join(f"[{r.get('label', r.get('url', ''))}]({r.get('url', '')})" for r in s["refs"])
            lines += [f"> 延伸阅读：{refs}", ""]
        lines += ["---", ""]

    if meta.get("sources"):
        lines += ["## 延伸阅读", ""]
        for s in meta["sources"]:
            lines.append(f"- [{s['title']}]({s['url']})：{s['usedFor']}")
    return "\n".join(lines).rstrip() + "\n"
