"""Build offline players and the static gallery from native demo sources."""

import base64, json, re, shutil, subprocess, zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE / "dist"
WORK = HERE / "build"


def shader(src, demo, name):
    # Translate the small GLSL 450 subset used by the pixel demos to GLSL ES.
    s = (src / name).read_text()
    s = re.sub(r"layout\(.*?\)\s*uniform", "uniform", s)
    if name == "finish.frag":
        s = s.replace(
            "vec2 p=(gl_FragCoord.xy",
            "vec2 p=(vec2(gl_FragCoord.x,float(res.z)-gl_FragCoord.y)",
        )
    init = []
    s = s.replace("j*9,-64", "j*9.,-64").replace("if(j<10){", "if(j<10.){")

    s = re.sub(r"V\((11|12|18)\+b,", r"V(\1.+b,", s)
    s = s.replace("dim=res.yz", "dim=vec2(res.yz)")
    if demo == "AfterHours" and name == "shade.frag":
        s = s.replace("sign(", "marquee(")
    # ES requires floating point literals at float argument positions.
    functions = re.findall(r"\b(?:bool|void|float) (\w+)\(([^)]*)\)\s*\{", s)
    for name, args in functions:
        types = args.split(",")
        for m in reversed(list(re.finditer(r"\b" + name + r"\(", s))):
            depth = 0
            start = m.end()
            idx = 0
            changes = []
            for pos in range(start, len(s)):
                ch = s[pos]
                if depth == 0 and ch in ",)":
                    arg = s[start:pos]
                    if (
                        idx < len(types)
                        and types[idx].strip().startswith("float")
                        and re.fullmatch(r" *-?\d+", arg)
                    ):
                        changes.append(pos)
                    if ch == ")":
                        break
                    start = pos + 1
                    idx += 1
                if ch == "(":
                    depth += 1
                if ch == ")":
                    depth -= 1
            for pos in reversed(changes):
                s = s[:pos] + "." + s[pos:]

    def hoist(m):
        init.append(m[2])
        return m[1] + " " + ",".join(re.findall(r"\b(\w+)=", m[2])) + ";"

    s = re.sub(r"^(float|V) (\w+=.*?;)$", hoist, s, flags=re.M)
    s = s.replace("void main(){", "void main(){" + "".join(init))
    return "#version 300 es\nprecision highp float;precision highp int;\n" + s


def synth(src, seconds, loop):
    subprocess.run(
        ["nasm", "-fbin", src / "song.inc", "-o", WORK / "song.bin"], check=True
    )
    asm = (src / "score.asm").read_text()
    params = "increments left right decay rise ".split() + (
        ["modulation"] if loop else ["indexDepth"]
    )
    with (WORK / "data.h").open("w") as out:
        print("#define N", 48000 * seconds, file=out)
        print("#define LOOP", int(loop), file=out)
        print("#define DELAY", re.search(r"add r12d,(\d+)", asm)[1], file=out)
        if not loop:
            print(
                "#define BASS", re.search(r"lea eax,\[rsi\*(\d+)\]", asm)[1], file=out
            )
        for name in params:
            nums = re.search("^" + name + r":?\s+dd (.*)", asm, re.M)[1]
            print(
                "static const",
                "unsigned" if name == "increments" else "float",
                name + "[]={" + nums + "};",
                file=out,
            )
        for name in ["wet", "release", "gain"] + (
            ["tri", "pulse", "glide"] if loop else ["rev"]
        ):
            print(
                "static const float",
                name + "=" + re.search("^" + name + r" dd (.*)", asm, re.M)[1] + ";",
                file=out,
            )
        print(
            "static const unsigned char song[]={"
            + ",".join(map(str, (WORK / "song.bin").read_bytes()))
            + "};",
            file=out,
        )
    wasm = WORK / (src.parent.name + ".wasm")
    subprocess.run(
        [
            "clang",
            "--target=wasm32",
            "-O3",
            "-nostdlib",
            "-ffp-contract=off",
            "-I",
            WORK,
            "-Wl,--no-entry,--allow-undefined,--export=render,--strip-all",
            HERE / "audio.c",
            "-o",
            wasm,
        ],
        check=True,
    )
    return base64.b64encode(wasm.read_bytes()).decode()


def build():
    for folder in [OUT, WORK]:
        folder.mkdir(exist_ok=True)
    entries = json.loads((HERE / "catalog.json").read_text())
    for item in entries:
        demo = item["dir"]
        root = HERE.parent / demo
        src = root / "src"
        shaders = [
            shader(src, demo, file)
            for file in ["screen.vert", "shade.frag", "finish.frag"]
        ]
        music = synth(src, item["seconds"], demo == "PocketUniverse")
        html = (
            (HERE / "player.html")
            .read_text()
            .replace("SHADERS", json.dumps(shaders))
            .replace("AUDIO64", music)
            .replace(
                "CONFIG", json.dumps([*item["grid"], item["seconds"], item["cover"]])
            )
            .replace("TITLE", item["title"])
        )
        size = len(html.encode())
        if size > 65536:
            raise ValueError(f"{demo} exceeds limit at {size} bytes")
        print(demo, size)
        item["bytes"] = size
        (OUT / (demo + ".html")).write_text(html)
        for key in ["hero", "thumb"]:
            image = root / "docs" / (item[key] + ".png")
            shutil.copy(image, OUT / (demo + "-" + key + ".png"))

    (OUT / "index.html").write_text(
        (HERE / "index.html").read_text().replace("CATALOG_DATA", json.dumps(entries))
    )
    for file in ["style.css", "gallery.js"]:
        shutil.copy(HERE / file, OUT / file)
    with zipfile.ZipFile(OUT / "64kb-source.zip", "w", zipfile.ZIP_DEFLATED) as archive:
        archive.write(HERE.parent / "LICENSE", "LICENSE")
        for name in [
            "README.md",
            "build.py",
            "audio.c",
            "player.html",
            "catalog.json",
            "index.html",
            "style.css",
            "gallery.js",
            "test.cjs",
        ]:
            archive.write(HERE / name, "site/" + name)
        for item in entries:
            root = HERE.parent / item["dir"]
            for name in [
                "src/song.inc",
                "src/score.asm",
                "src/shade.frag",
                "src/finish.frag",
                "src/screen.vert",
                *["docs/" + item[k] + ".png" for k in ["hero", "thumb"]],
            ]:
                archive.write(root / name, item["dir"] + "/" + name)


if __name__ == "__main__":
    build()
