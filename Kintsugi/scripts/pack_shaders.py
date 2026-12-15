#!/usr/bin/env python3
"""Safe GLSL shader packer: strips comments and compresses whitespace without token-pasting bugs."""
import os
import re
import sys


def minify_glsl(src: str) -> str:
    src = re.sub(r"/\*.*?\*/", "", src, flags=re.S)
    out = []
    for raw_line in src.splitlines():
        line = re.sub(r"//.*", "", raw_line).strip()
        if not line:
            continue
        if line.startswith("#"):
            out.append("\n" + line + "\n")
        else:
            line = re.sub(r"\s+", " ", line)
            line = re.sub(r"\s*([{}();,?:<>!=&|]+)\s*", r"\1", line)
            # Strip spaces around + - * / only when safe (avoiding ++, --, /*, */)
            line = re.sub(r"(?<![+\-/*])\s*([+\-*/])\s*(?![+\-/*])", r"\1", line)
            # Collapse float literals like 0.0 -> .0? Keep safe readability; strip trailing zeros in 1.000 -> 1.0
            out.append(line)
    res = ""
    for item in out:
        if item.startswith("\n"):
            if res and not res.endswith("\n"):
                res += "\n"
            res += item.lstrip("\n")
        else:
            if res and not res.endswith(("\n", ";", "{", "}", "(", ",")):
                if re.match(r"^[A-Za-z0-9_]", item) and re.search(r"[A-Za-z0-9_]$", res):
                    res += " "
            res += item
    return res.strip() + "\n"


def main():
    if len(sys.argv) < 3:
        sys.exit(1)
    out_path = sys.argv[1]
    shader_files = sys.argv[2:]
    with open(out_path, "w", encoding="utf-8") as out:
        out.write("#pragma once\n")
        for path in shader_files:
            name = os.path.basename(path).replace(".", "_")
            with open(path, "r", encoding="utf-8") as f:
                mini = minify_glsl(f.read())
            esc = mini.replace("\\", "\\\\").replace('"', '\\"').replace("\n", "\\n")
            out.write(f'static const char sh_{name}[] = "{esc}";\n')


if __name__ == "__main__":
    main()
