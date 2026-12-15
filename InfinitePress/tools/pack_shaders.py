#!/usr/bin/env python3
import re
import sys
from pathlib import Path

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
    return ''.join(out).strip() + '\n'

def main():
    vert_path, frag_path, out_inc = sys.argv[1], sys.argv[2], sys.argv[3]
    out_dir = Path(out_inc).parent
    vert_bin = out_dir / 'vert.bin'
    frag_bin = out_dir / 'frag.bin'
    vert_bin.write_bytes(minify_glsl(Path(vert_path).read_text()).encode('ascii'))
    frag_bin.write_bytes(minify_glsl(Path(frag_path).read_text()).encode('ascii'))
    Path(out_inc).write_text(
        'section .rodata\n'
        'vert_src:\n'
        f'    incbin "{vert_bin.name}"\n'
        '    db 0\n'
        'frag_src:\n'
        f'    incbin "{frag_bin.name}"\n'
        '    db 0\n'
    )

if __name__ == '__main__':
    main()
