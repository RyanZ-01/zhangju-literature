# -*- coding: utf-8 -*-
"""把每个模块的题库导出到同目录的 question-bank.md。

用法：python tools/export_markdown.py

自动发现 modules/manifest.js 中登记的模块，并同步 modules/_template/ 的示例题库；
不读取旧式 data/ 目录。
"""
import sys

from module_lib import ModuleError, markdown_name, module_records, render_markdown, write_text


def main():
    for record in module_records(include_template=True):
        text = render_markdown(record["data"])
        target = record["dir"] / markdown_name(record)
        write_text(target, text)
        count = len(record["data"]["bank"].get("items", []))
        label = "template" if record["origin"] == "template" else record["key"]
        print(f"exported: {label} -> {record['rel'].rsplit('/', 1)[0]}/{target.name}  items: {count}")


if __name__ == "__main__":
    try:
        sys.stdout.reconfigure(encoding="utf-8")
        main()
    except ModuleError as exc:
        print("ERROR:", exc, file=sys.stderr)
        sys.exit(1)
