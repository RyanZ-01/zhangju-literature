# -*- coding: utf-8 -*-
"""把 data/*.json 同步为浏览器可直接加载的 data/*.js。

- foreign-literature.json        → foreign-literature.js        (window.FOREIGN_LIT_BANK)
- contemporary-literature.json   → contemporary-literature.js   (window.CONTEMPORARY_LIT_BANK)
"""
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data")

SUBJECTS = [
    ("foreign-literature.json", "foreign-literature.js", "window.FOREIGN_LIT_BANK"),
    ("contemporary-literature.json", "contemporary-literature.js", "window.CONTEMPORARY_LIT_BANK"),
]

for src_name, dst_name, var in SUBJECTS:
    src = os.path.join(DATA, src_name)
    dst = os.path.join(DATA, dst_name)
    if not os.path.exists(src):
        print("skip (missing):", src)
        continue
    with open(src, "r", encoding="utf-8") as f:
        data = json.load(f)
    with open(dst, "w", encoding="utf-8") as f:
        f.write(var + " = ")
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.write(";\n")
    print("synced:", dst_name, "items:", len(data.get("items", [])))
