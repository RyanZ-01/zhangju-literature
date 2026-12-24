# -*- coding: utf-8 -*-
"""把 data/foreign-literature.json 同步为浏览器可直接加载的 data/foreign-literature.js。"""
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = os.path.join(ROOT, "data", "foreign-literature.json")
dst = os.path.join(ROOT, "data", "foreign-literature.js")

with open(src, "r", encoding="utf-8") as f:
    data = json.load(f)

with open(dst, "w", encoding="utf-8") as f:
    f.write("window.FOREIGN_LIT_BANK = ")
    json.dump(data, f, ensure_ascii=False, indent=2)
    f.write(";\n")

print("synced:", dst, "items:", len(data.get("items", [])))
