#!/usr/bin/env python3
"""Build-time shader and player packer. Standard library only.

Native: pack.py [--shorten] <out.inc> <SYMBOL> <file> [<SYMBOL> <file> ...]
Web:    import pack; pack.gzip_page(html, title) or pack.cm_page(html, title)

The CM stream mixes six byte contexts and a match model, then drives a binary
arithmetic coder. Every step uses integers or + - * / on IEEE doubles, so
this file, cm.asm and unpack.js agree bit for bit. Change all three together.
"""

import array
import base64
import gzip
import re
import sys
from collections import Counter
from pathlib import Path

MASKS = (0, 1, 3, 7, 15, 63)  # Bit k selects the byte k+1 positions back.
MUL = 0x2F0B4C47
RATE_LIMIT = 16
NATIVE_BITS = 18
WEB_BITS = 20
U32 = 0xFFFFFFFF

# ASCII that survives a template literal inside <script>, minus NUL, CR and $<\`
ALPHABET = [c for c in range(128) if c not in (0, 13, 36, 60, 92, 96)]


def _code(data, radix, digits, bits, size=None):
    """Encode data, or decode size bytes from data when size is given."""
    decode = size is not None
    count = len(MASKS)
    shift = 32 - bits
    table = []
    total = -9.0
    for i in range(4096):
        q = (i + 0.5) / 4096
        table.append(total)
        total += 1 / (4096 * q * (1 - q))
    middle = table[2048]
    table = [v - middle for v in table]
    weights = [0.3] * (count + 1)
    probs = [array.array("d", bytes(8 << bits)) for _ in MASKS]
    seen = [bytearray(1 << bits) for _ in MASKS]
    last = {}
    top = radix ** (digits - 1)
    low, high, code, pos = 0, top * radix - 1, 0, 0
    out = bytearray()
    text = bytearray() if decode else data
    if decode:
        data = bytes(data) + bytes(digits)
        for pos in range(digits):
            code = code * radix + data[pos]
        pos = digits
    match = run = 0
    for i in range(size if decode else len(data)):
        hashes = []
        for j, mask in enumerate(MASKS):
            y, k = j, i
            while mask:
                k -= 1
                if mask & 1:
                    y = (y + (text[k] if k >= 0 else 0) + 1) * MUL & U32
                mask >>= 1
            hashes.append(y)
        slot = hashes[-1] >> shift
        if not run:
            match = last.get(slot, 0)
            run = 1 if match else 0
            match -= 1
        last[slot] = i + 1
        expected = text[match] | 256 if run else 0
        ctx = 1
        for t in range(7, -1, -1):
            inputs, cells, dot = [], [], 0.0
            for j in range(count):
                x = ((hashes[j] + ctx) * MUL & U32) >> shift
                v = table[int((probs[j][x] + 0.5) * 4096)]
                cells.append(x)
                inputs.append(v)
                dot += weights[j] * v
            v = 0.0
            if run and expected >> (t + 1) == ctx:
                v = min(run, 24) * 0.25
                if not expected >> t & 1:
                    v = -v
            inputs.append(v)
            dot += weights[count] * v
            q = 1 - dot / 4096
            for _ in range(12):
                q *= q
            q = 1 / (1 + q)
            split = low + ((high - low) * (int(q * 65534) + 1) >> 16)
            bit = int(code <= split) if decode else text[i] >> t & 1
            if bit:
                high = split
            else:
                low = split + 1
            while (digit := low // top) == high // top:
                low = (low - digit * top) * radix
                high = (high - digit * top) * radix + radix - 1
                if decode:
                    code = (code - digit * top) * radix
                    code += data[pos] if pos < len(data) else 0
                    pos += 1
                else:
                    out.append(digit)
            step = (bit - q) * 0.004
            weights = [w + step * v for w, v in zip(weights, inputs)]
            for j, x in enumerate(cells):
                p, n = probs[j], seen[j]
                p[x] += (bit - 0.5 - p[x]) / (n[x] + 1.4)
                if n[x] < RATE_LIMIT:
                    n[x] += 1
            ctx = ctx * 2 + bit
        byte = ctx & 255
        if decode:
            text.append(byte)
        if run:
            if text[match] == byte:
                run += 1
                match += 1
            else:
                run = 0
    if decode:
        return bytes(text)
    for _ in range(digits):
        out.append(low // top)
        low = low % top * radix
    return bytes(out)


def compress(data, web=False):
    """Return a verified CM stream: bytes for cm.asm, base-122 digits for unpack.js."""
    if not data:
        raise ValueError("Nothing to pack")
    form = (len(ALPHABET), 5, WEB_BITS) if web else (256, 4, NATIVE_BITS)
    packed = _code(data, *form)
    if _code(packed, *form, size=len(data)) != data:
        raise ValueError("CM round trip failed")
    return packed


def minify(src):
    """Strip comments and whitespace from GLSL. Keep directives on their own lines."""
    src = re.sub(r"/\*.*?\*/", " ", src, flags=re.S)
    src = re.sub(r"//[^\n]*", "", src)
    out = ""
    for line in src.splitlines():
        line = re.sub(r"\s+", " ", line.strip())
        if not line:
            continue
        if line.startswith("#"):
            out += ("\n" if out and out[-1] != "\n" else "") + line + "\n"
            continue
        line = re.sub(r"\s*([{}();,=+\-*/<>!&|?:~^%\[\]])\s*", r"\1", line)
        if re.search(r"\w\Z", out) and re.match(r"\w", line):
            out += " "
        out += line
    return out


TOKEN = re.compile(
    r"(?:\d+\.\d*|\.\d+|\d+)(?:[eE][+-]?\d+)?[uUfF]*|[A-Za-z_]\w*|\s+|.", re.S
)
TYPE = re.compile(
    r"void|bool|int|uint|float|double|[biud]?vec[234]|d?mat[234](?:x[234])?"
)
SWIZZLE = re.compile(r"[xyzw]{1,4}|[rgba]{1,4}|[stpq]{1,4}")
# Names a declaration may shadow. Renaming one would also rename the builtin.
RESERVED = set(
    """main core es layout location binding component offset align set index std140
    std430 shared packed row_major column_major early_fragment_tests local_size_x
    local_size_y local_size_z
    attribute const uniform varying buffer coherent volatile restrict readonly
    writeonly centroid flat smooth noperspective patch sample break continue do for
    while switch case default if else subroutine in out inout true false invariant
    precise discard return lowp mediump highp precision struct defined
    asm class union enum typedef template this resource goto inline noinline public
    static extern external interface long short half fixed unsigned superp input
    output common partition active filter sizeof cast namespace using
    radians degrees sin cos tan asin acos atan sinh cosh tanh asinh acosh atanh pow
    exp log exp2 log2 sqrt inversesqrt abs sign floor trunc round roundEven ceil fract
    mod modf min max clamp mix step smoothstep isnan isinf fma frexp ldexp length
    distance dot cross normalize faceforward reflect refract matrixCompMult
    outerProduct transpose determinant inverse lessThan lessThanEqual greaterThan
    greaterThanEqual equal notEqual any all not dFdx dFdy fwidth barrier""".split()
)


def shorten(sources):
    """Shorten literals and declared names, one shared mapping for all sources.

    A single injective map needs no scope analysis. Uniforms keep the names the
    host looks up. Undeclared names, builtins and swizzles stay untouched.
    """
    sources = [TOKEN.findall(s) for s in sources]
    words = lambda t: re.match(r"[A-Za-z_]", t)
    structs, declared, uniforms, used = set(), set(), set(), Counter()
    for toks in sources:
        code = [t for t in toks if not t.isspace()]
        used.update(t for t in code if words(t))
        structs |= {b for a, b in zip(code, code[1:]) if a == "struct"}
    for toks in sources:
        code = [t for t in toks if not t.isspace()]
        for i, tok in enumerate(code):
            if tok == "uniform":
                # Covers declarator lists, blocks and block members.
                j, depth = i + 1, 0
                while j < len(code) and (depth or code[j] != ";"):
                    depth += (code[j] == "{") - (code[j] == "}")
                    uniforms.add(code[j])
                    j += 1
            elif tok == "define" and code[i - 1] == "#":
                declared.add(code[i + 1])
            elif TYPE.fullmatch(tok) or tok in structs or tok == "struct":
                j = i + 1
                if j < len(code) and words(code[j]):
                    declared.add(code[j])
                    # Later names in a list: float a = f(x, y), b = 1.0;
                    depth = 0
                    while j < len(code) and depth >= 0 and code[j] not in ";{}":
                        depth += (code[j] in "([") - (code[j] in ")]")
                        if depth == 0 and code[j] == "," and words(code[j + 1]):
                            declared.add(code[j + 1])
                        j += 1
    fixed = {t for t in used if t in RESERVED or t in uniforms or t.startswith("gl_")}
    fixed |= {t for t in used if SWIZZLE.fullmatch(t) or TYPE.fullmatch(t)}
    names = declared & set(used) - fixed
    taken = (set(used) - names) | RESERVED
    letters = "etaoinsrhldcupmfgybwvkxjqz"
    letters += letters.upper()
    pool = (
        n
        for n in [*letters, *(a + b for a in letters for b in letters)]
        if n not in taken and not SWIZZLE.fullmatch(n)
    )
    rename = {n: next(pool) for n, _ in used.most_common() if n in names}

    def literal(tok):
        if not re.fullmatch(r"\d+\.\d*|\.\d+", tok):
            return rename.get(tok, tok)
        whole, part = tok.split(".")
        whole, part = whole.lstrip("0"), part.rstrip("0")
        return whole + "." + part if whole or part else "0."

    out = []
    for toks in sources:
        text, directive = "", False
        for tok in toks:
            if tok == "#":
                directive = True
            fixed_line = directive and re.search(r"#(version|extension|pragma|line)\b[^\n]*$", text)
            text += tok if fixed_line else literal(tok)
            if "\n" in tok:
                directive = False
        out.append(text)
    return out


def native(out, pairs, short=False):
    """Write a NASM include that defines each SYMBOL inside the unpacked buffer."""
    sources = [minify(Path(path).read_text()) for _, path in pairs]
    if short:
        sources = shorten(sources)
    data = b"".join(s.encode("ascii") + b"\0" for s in sources)
    packed = compress(data)
    out.parent.mkdir(parents=True, exist_ok=True)
    stream = out.with_suffix(".cm")
    stream.write_bytes(packed)
    lines = [
        "; Generated by tools/kit/pack.py",
        f"%define CM_LEN {len(data)}",
        f"%define CM_BITS {NATIVE_BITS}",
        '%include "cm.asm"',
        "section .rodata",
        f'cm_packed: incbin "{stream.name}"',
    ]
    offset = 0
    for (symbol, _), source in zip(pairs, sources):
        lines.append(f"{symbol} equ cm_out + {offset}")
        offset += len(source) + 1
    out.write_text("\n".join(lines) + "\n")
    print(f"Packed {len(pairs)} shaders: {len(data)} -> {len(packed)} bytes")


def _page(title, script):
    return (
        f"<!doctype html><meta charset=utf-8><title>{title} · 64kb</title>\n"
        '<body style="background:#090b10;color:white"><script>\n' + script + "</script>"
    )


def gzip_page(html, title):
    """Wrap a player in base64 gzip. Fastest to open, the default choice."""
    data = base64.b64encode(gzip.compress(html.encode(), 9, mtime=0)).decode()
    return _page(
        title,
        "(async()=>{\nconst data=Uint8Array.from(atob('" + data + "'),"
        "c=>c.charCodeAt(0));\n"
        'const stream=new Blob([data]).stream().pipeThrough(new DecompressionStream("gzip"));\n'
        "const source=await new Response(stream).text();\n"
        "document.open();document.write(source);document.close()\n"
        "})().catch(e=>document.body.textContent=e.message)\n",
    )


def cm_page(html, title):
    """Wrap a player in CM text. About 30% smaller, slower to open on phones."""
    data = html.encode()
    text = "".join(chr(ALPHABET[d]) for d in compress(data, web=True))
    script = (Path(__file__).resolve().parent / "unpack.js").read_text()
    script = re.sub(r"^\s*//.*\n|^\s+", "", script, flags=re.M)
    script = script.replace("SIZE", str(len(data))).replace("BITS", str(WEB_BITS))
    return _page(title, script.replace("DATA", text))


if __name__ == "__main__":
    args = sys.argv[1:]
    short = "--shorten" in args
    args = [a for a in args if a != "--shorten"]
    if len(args) < 3 or len(args) % 2 == 0:
        sys.exit(__doc__)
    native(Path(args[0]), list(zip(args[1::2], args[2::2])), short)
