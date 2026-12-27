# -*- coding: utf-8 -*-
"""整理模块脚本格式（可选）。

用法：python tools/sync_data.py

运行时只读取 modules/manifest.js 登记的 modules/<key>/module.js。
本脚本把每个已登记模块以及 modules/_template/module.js 重新排版为标准格式，
但不会改写其中的知识内容。日常新增模块并不要求运行本脚本。
"""
import sys

from module_lib import ModuleError, encode_module, module_records, read_text, write_text


def main():
    changed = 0
    records = module_records(include_template=True)
    for record in records:
        path = record["dir"] / "module.js"
        formatted = encode_module(record["data"])
        if read_text(path) != formatted:
            write_text(path, formatted)
            changed += 1
        print(f"formatted: {record['rel']}  items: {len(record['data']['bank'].get('items', []))}")
    print(f"done: {len(records)} module(s), {changed} rewritten")


if __name__ == "__main__":
    try:
        sys.stdout.reconfigure(encoding="utf-8")
        main()
    except ModuleError as exc:
        print("ERROR:", exc, file=sys.stderr)
        sys.exit(1)
