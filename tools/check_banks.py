"""核对专题顺序、各题字段、模拟卷、离线数据及打印稿。用法：python tools/check_banks.py"""
import json
import re
from collections import Counter
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent.parent
KINDS = {"作品解读", "批评观点", "文献观点", "文学史背景", "对读提示"}
TYPES = ["knowledge", "termChoice", "term", "short", "essay"]
LOCATORS = re.compile(r"教材|教科书|主编|编者|课件|幻灯片|讲义|课堂笔记|PPT|第\s*[\d一二三四五六七八九十百]+\s*页|(?<![a-z])P\s*\d+", re.I)


def check(subject, totals, periods, topic_count, markdown):
    path = ROOT / "data" / f"{subject}-literature.json"
    bank = json.loads(path.read_text(encoding="utf-8"))
    js = path.with_suffix(".js").read_text(encoding="utf-8").strip()
    assert js.startswith(f"window.{subject.upper()}_LIT_BANK = ") and js.endswith(";")
    assert json.loads(js.split(" = ", 1)[1][:-1]) == bank, "请先执行 sync_data.py"
    md = (ROOT / markdown).read_text(encoding="utf-8")
    assert not LOCATORS.search(md), "发现文档页码或编者信息"
    rows = bank["items"]
    by_id = {row["id"]: row for row in rows}
    assert len(by_id) == len(rows) == bank["meta"]["count"] == sum(totals)
    assert Counter(i["typeKey"] for i in rows) == dict(zip(TYPES, totals))
    assert [t["key"] for t in bank["types"]] == TYPES
    assert [sum(i["periodKey"] == p["key"] for i in rows) for p in bank["periods"]] == periods
    assert len({i["prompt"] for i in rows}) == len(rows)
    groups = [(p["key"], t["name"]) for p in bank["periods"] for t in p["topics"]]
    assert len(groups) == len({t for _, t in groups}) == topic_count
    assert all(t["focus"].strip() for p in bank["periods"] for t in p["topics"])
    assert list(dict.fromkeys((i["periodKey"], i["topic"]) for i in rows)) == groups
    assert re.findall(r"^### (.+)$", md, re.M) == [name for _, name in groups]
    assert len(re.findall(r"^#### ", md, re.M)) == len(rows)
    urls = {s["url"]: s["title"] for s in bank["meta"]["sources"]}
    used = set()
    previous = (-1, -1)
    for n, i in enumerate(rows, 1):
        key = i["id"]
        order = (groups.index((i["periodKey"], i["topic"])), TYPES.index(i["typeKey"]))
        assert i["order"] == n and order >= previous, key
        previous = order
        assert i["prompt"] in md and i["title"].strip(), key
        assert not LOCATORS.search(json.dumps(i, ensure_ascii=False)), key
        src = i["source"]
        assert src["kind"] in KINDS and src["work"].strip() and src["note"].strip(), key
        assert not (set(src) - {"kind", "work", "note", "refs"}), key
        assert src["work"] in md and src["note"] in md, key
        for ref in src.get("refs", []):
            url = ref["url"]
            assert urlsplit(url).scheme == "https" and ref["label"] == urls[url], key
            used.add(url)
        if i["typeKey"] in TYPES[:2]:
            opts = [v.strip() for v in i["options"]]
            assert i["mode"] == "choice" and len(set(opts)) == len(opts) == 4 and all(opts), key
            assert type(i["answerKey"]) is int and 0 <= i["answerKey"] < 4, key
            assert i["explanation"].strip() and opts[i["answerKey"]] not in i["prompt"], key
        else:
            assert i["mode"] == "open" and i["answer"].strip() and i["keyPoints"], key
    assert used == set(urls)
    if subject == "foreign":
        originals = {f"{p}-{n:02d}" for p, size in [("ancient", 5), ("medieval", 5),
                     ("renaissance", 8), ("classicism", 4)] for n in range(1, size + 1)}
        assert all(by_id[k]["mode"] == "open" for k in originals)
        assert by_id["medieval-02"]["periodKey"] == "ancient"
    else:
        assert len(bank["mockExams"]) == 3
        assigned = set()
        for ex in bank["mockExams"]:
            secs = ex["sections"]
            assert [s["typeKey"] for s in secs] == ["choice", "term", "short", "essay"]
            assert [len(s["ids"]) for s in secs] == [10, 4, 4, 2]
            assert [s.get("choose") for s in secs] == [None, None, None, 1]
            assert len({by_id[k]["periodKey"] for k in secs[0]["ids"]}) == 5
            for sec in secs:
                for k in sec["ids"]:
                    item = by_id[k]
                    assert k not in assigned, k
                    assert ("choice" if item["mode"] == "choice" else item["typeKey"]) == sec["typeKey"], k
                    assigned.add(k)
        assert len(assigned) == 60
    print(f"{subject}: {len(rows)} questions, {len(groups)} topics, {len(used)} references, OK")
    return set(by_id)


if __name__ == "__main__":
    foreign = check("foreign", [74, 23, 9, 12, 17], [35, 36, 36, 28], 16, "question-bank.md")
    contemporary = check("contemporary", [111, 32, 22, 23, 18], [44, 26, 60, 36, 40], 27,
                         "question-bank-contemporary.md")
    assert not foreign.intersection(contemporary)
