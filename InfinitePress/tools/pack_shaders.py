#!/usr/bin/env python3
import re
import sys

def minify_glsl(src: str) -> str:
    src = re.sub(r'/\*.*?\*/', '', src, flags=re.S)
    lines = []
    for raw in src.splitlines():
        line = re.sub(r'//.*', '', raw).strip()
        if not line:
            continue
        lines.append(line)
    out = []
    for line in lines:
        if line.startswith('#'):
            if out and not out[-1].endswith('\n'):
                out.append('\n')
            out.append(line + '\n')
        else:
            line = re.sub(r'\s+', ' ', line)
            line = re.sub(r'\s*([{}()\[\];,=<>!&|?:])\s*', r'\1', line)
            line = re.sub(r'\s*\*\s*(?![/])', '*', line)
            out.append(line + ' ')
    return ''.join(out).strip()

def c_escape(s: str) -> str:
    out = []
    for line in s.split('\n'):
        esc = line.replace('\\', '\\\\').replace('"', '\\"')
        out.append(f'"{esc}\\n"')
    return '\n'.join(out)

def main():
    vert_path, frag_path, out_path = sys.argv[1], sys.argv[2], sys.argv[3]
    with open(vert_path) as f:
        vert = minify_glsl(f.read())
    with open(frag_path) as f:
        frag = minify_glsl(f.read())
    with open(out_path, 'w') as f:
        f.write('#pragma once\n')
        f.write(f'static const char *VERT_SRC =\n{c_escape(vert)};\n\n')
        f.write(f'static const char *FRAG_SRC =\n{c_escape(frag)};\n')

if __name__ == '__main__':
    main()
