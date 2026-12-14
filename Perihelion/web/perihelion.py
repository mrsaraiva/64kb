"""Lower Perihelion's AVX-512 scene to one ray per GLSL invocation."""

import base64, gzip, json, re, struct, subprocess, tempfile
from pathlib import Path

HERE = Path(__file__).parent

# NASM expands scene macros (moons, comets, etc.). Keep visual.asm's math
# primitives intact. Scalar CPU jumps become structured per-ray branches.
FLOW = {
    ".water:": "if(wet){",
    "jz .dry": "if(k2){",
    ".dry:": "}}",
    "jb .planet": "if(shot==6){",
    ".planet:": "}if(shot<3||shot==7){",
    "jne .noMeteors": "if(shot==2){",
    ".noMeteors:": "}",
    "jz .rings": "if(k3){",
    ".rings:": "}",
    "jne .farMoons": "if(shot==0){",
    ".farMoons:": "}else if(shot!=1){",
    ".satellitesEnd:": "}",
    "jz .end": "if(k3){",
    ".end:": "}",
    ".crater:": "for(int j=0;j<3;j++){",
    "jnz .crater": "}",
    ".machine:": "}else if(shot==5){",
    ".normal:": "}else{",
    ".gate:": "for(int j=0;j<6;j++){",
    "jz .bore": "if(!k2)break;",
    "jz .nextGate": "if(k2){",
    ".nextGate:": "}",
    "jnz .gate": "}",
    ".nextRing:": "for(int i=0;i<54;i+=6){",
    "jz .skip": "if(!k2)continue;",
    ".trace:": "for(int j=0;j<26;j++){",
    "jz .hit": "if(!k5)break;",
    "jnz .trace": "}",
    "jb .nextRing": "}",
    ".satellite:": "for(int i=0;i<30;i+=6){",
    "jz .satNext": "if(!k2)continue;",
    "jb .satellite": "}",
    ".finish:": "}",
    ".reflect:": "if(wet){",
    "jne .sunrise": "if(shot==6){",
    ".sunrise:": "}else{",
    ".scattered:": "}",
    "jz .noPeaks": "if(k1){",
    ".ridge:": "for(int i=0;i<21;i+=7){",
    "jz .nextRange": "if(!k4)continue;",
    "jb .ridge": "}",
    ".noPeaks:": "}",
    "jne .beyond": "if(shot==6){",
    ".beyond:": "}",
    ".grade:": "}",
    "jne .film": "if(shot==7){",
    "jz .film": "if(k1){",
    ".stroke:": "for(int i=0;i<letters.length();i+=4){",
    "jb .stroke": "}",
    ".film:": "}}",
    "ja .lensEnd": "if(shot<=2){",
    ".lensEnd:": "}",
}
OPS = {
    "mul": "*",
    "addf": "+",
    "subf": "-",
    "vaddps": "+",
    "vmulps": "*",
    "vsubps": "-",
    "vdivps": "/",
}


def translate(lines):
    for line in lines:
        line = re.sub(r"\.\.@\d+", "", line.strip()).replace("zmm", "r")
        if line in FLOW:
            yield FLOW[line]
            continue
        op, _, args = line.partition(" ")
        if op in (
            "cmp",
            "xor",
            "add",
            "mov",
            "dec",
            "kortestw",
            "vcvtdq2ps",
            "vshufps",
            "vpmovzxbd",
            "jmp",
            "je",
            "jb",
            "ja",
            "jne",
            "jz",
            "dd",
            "db",
            ".loopAmp",
            "[section",
        ) or op.endswith(":"):
            continue
        args = args.replace("{1to16}", "").replace("[.loopAmp]", "0.023")
        args = re.sub(
            r"\[\.(ranges|orbits)\+r\w+(?:\+(\d+))?\]",
            lambda m: f"{m[1]}[i+{int(m[2] or 0) // 4}]",
            args,
        )
        a, b, c, d, e = (args.split(",") + [""] * 4)[:5]
        dest = a.split("{")[0]
        if op in OPS:
            expr = f"{b}{OPS[op]}({c})"
        elif op == "vfmadd231ps":
            expr = f"{a}+{b}*{c}"
        elif op == "vfnmadd231ps":
            expr = f"{a}-{b}*{c}"
        elif op == "square":
            expr = f"{a}+{b}*{b}"
        elif op == "sat":
            expr = f"clamp({a},0.,1.)"
        elif op == "absf":
            expr = f"abs({b})"
        elif op == "wave":
            expr = f"wave({b})"
        elif op == "glow":
            expr = f"1./(1.+{b}*{c})"
        elif op == "rotate":
            yield f"rot({c},{d},{e},{a},{b});"
            continue
        elif op in ("color", "localColor", "dim"):
            cond = f"if({e or 'k4'})" if op == "localColor" else ""
            yield (
                cond
                + "{"
                + "".join(
                    f"r{i + 16}*={a};" if op == "dim" else f"r{i + 16}+={a}*{x};"
                    for i, x in enumerate([b, c, d])
                )
                + "}"
            )
            continue
        elif op == "get":
            expr = "s" + b
        elif op == "save":
            dest = "s" + a
            expr = b
        elif op in ("vmovaps", "F"):
            expr = b
        elif op == "vmovups":
            dest = "depth"
            expr = b
        elif op == "vpbroadcastd":
            expr = "float(shot)"
        elif op == "vbroadcastss":
            expr = b if b != "xmm2" else f"letters[i+{int(a[1:]) - 3}]"
        elif op == "vcmpps":
            expr = b + ("<" if d == "1" else ">") + c
        elif op in ("kandw", "korw", "kandnw"):
            expr = (
                ("!" if op == "kandnw" else "")
                + b
                + ("||" if op == "korw" else "&&")
                + c
            )
        elif op in ("vsqrtps", "vrsqrt14ps", "vrcp14ps"):
            expr = {"vsqrtps": "sqrt", "vrsqrt14ps": "inversesqrt", "vrcp14ps": "1./"}[
                op
            ] + f"({b})"
        elif op in ("vminps", "vmaxps"):
            expr = f"{op[1:4]}({b},{c})"
        elif op == "vrndscaleps":
            expr = ("floor" if c == "1" else "roundEven") + f"({b})"
        elif op == "vcvtps2dq":
            dest = "i" + a
            expr = f"int(roundEven({b}))"
        elif op == "vpandd":
            dest = "i" + a
            expr = f"i{b}&511"
        elif op == "vpaddd":
            dest = "i" + a
            expr = f"i{b}+i{c}"
        elif op in ("vpslld", "vpsrld"):
            dest = "i" + a
            expr = f"i{b}<<{c}" if op == "vpslld" else f"int(uint(i{b})>>{c})"
        elif op == "fetch":
            expr = f"rnd(i{b}+({c})/4)"
        elif op == "call":
            yield (
                "r2=lattice(vec2(r0,r1));"
                if a == "sample"
                else f"r10=cloud(vec2(r0,r1),{str(a == 'ridgeField').lower()});"
            )
            continue
        else:
            raise ValueError(line)
        if "{" in a:
            expr = (
                a.split("{")[1][:2] + "?" + expr + ":" + ("0." if "{z}" in a else dest)
            )
        yield f"{dest}={expr};"


def assemble(src, text, flag):
    with tempfile.TemporaryDirectory() as folder:
        source = Path(folder) / "input.asm"
        target = Path(folder) / "output"
        source.write_text(text)
        subprocess.run(["nasm", flag, "-o", target, source], cwd=src, check=True)
        return target.read_bytes()


def build(src, work):
    def read(name):
        return (src / (name + ".asm")).read_text()

    score = assemble(src, read("score").split("align 64")[0], "-fbin")
    (work / "orbit.h").write_text(
        "static const float chord[]={"
        + ",".join(map(str, struct.unpack("<96f", score[:384])))
        + "};\nstatic const int pattern[]={"
        + ",".join(map(str, score[384:]))
        + "};"
    )
    visual = read("visual")
    core = (
        visual.split(".ray:\n")[1]
        .split("%assign i 0")[0]
        .split("addf zmm22,zmm22,zmm0")[1]
    )
    ops = assemble(src, core, "-E").decode()
    lines = [x.strip() for x in ops.splitlines() if x.strip() and not x.startswith("%")]
    code = "\n".join(translate(lines))

    def table(name, values):
        vals = [str(float(v)) for row in values for v in row.split(",")]
        return f"const float {name}[{len(vals)}]=float[](" + ",".join(vals) + ");\n"

    data = (
        table("orbits", re.findall(r"^ dd (.*)", read("machine"), re.M))
        + table("ranges", re.findall(r"^ dd (.*)", read("fjord"), re.M))
        + table("letters", re.findall(r"^ db (.*)", read("title"), re.M))
    )
    regs = (
        "float "
        + ",".join(f"{p}{i}" for p, n in [("r", 32), ("s", 64)] for i in range(n))
        + ";"
    )
    common = (HERE / "orbit.glsl").read_text()
    shader = (
        common.replace("TABLES", data).replace("REGISTERS", regs).replace("SCENE", code)
    )
    shots = [
        [float(v) for v in row.split(",")]
        for row in re.findall(r"^ shot (.*)", visual, re.M)
    ]
    ship = assemble(src, read("survey"), "-fbin")
    payload = [shader, shots, base64.b64encode(ship).decode()]
    packed = base64.b64encode(
        gzip.compress(json.dumps(payload).encode(), mtime=0)
    ).decode()
    return (HERE / "orbit.js").read_text().replace("PACKED", packed)
