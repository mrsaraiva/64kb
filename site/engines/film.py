"""Build native film score tables and adapt GLSL for WebGL 2."""

import re
import subprocess


def chimes(data):
    # Signed pitches select the side of each bell. The same rows drive the
    # hammer transients in the synth and the bead trajectories in the shaders.
    lead, answer, bass = data[:60], data[60:88], data[88:100]
    notes = [0] * 384
    for lane, (pitches, rows) in enumerate(
        [
            (lead, [*range(8, 24, 2), *range(24, 72), *range(72, 80, 2)]),
            (answer, range(24, 80, 2)),
            (bass, range(32, 80, 4)),
            ([38], [88]),
        ]
    ):
        for j, (pitch, row) in enumerate(zip(pitches, rows, strict=True)):
            notes[row * 4 + lane] = pitch if j % 2 == 0 else -pitch
    return notes


def score(src, work, seconds):
    demo = src.parent.name
    asm = (
        (src / "score.asm")
        .read_text()
        .split("section .data")[0]
        .split("section .bss")[0]
    )
    terra = (src / "bow.inc").exists()
    if terra:
        asm += "\n" + (src / "bow.inc").read_text()
    asm = re.sub(r";.*", "", asm)
    asm = re.sub(r"(?m)^[ \t]*\n", "", asm)
    embedded = demo in ("Carillon", "Palimpsest")
    part = src / "part.inc"
    if embedded:
        part = work / "notes.asm"
        part.write_text(asm.split("align")[0])
    subprocess.run(["nasm", "-fbin", part, "-o", work / "song.bin"], check=True)
    song = list((work / "song.bin").read_bytes())
    if demo == "Carillon":
        song = chimes(song)
    # Extract modal spectra and tuning directly from NASM declarations.
    with (work / "data.h").open("w") as out:

        def emit(line):
            print(line, file=out)

        emit(f"#define N {seconds * 48000}")
        emit("#define " + (demo.upper() if embedded else "ENSEMBLE") + " 1")
        if terra:
            emit("#define SERTAO 1")
        sign = "signed" if demo == "Carillon" else "unsigned"
        emit(f"static const {sign} char song[]={{" + ",".join(map(str, song)) + "};")
        for name, data in re.findall(r"^(\w+):\n((?: dd .*\n)+)", asm, re.M):
            values = ",".join(re.findall(r" dd (.*)", data))
            emit(f"static const float {name}[]={{ {values} }};")
        for name, values in re.findall(r"^(\w+) dd (.*)", asm, re.M):
            if name == "voices":
                emit("static const float *const voices[]={" + values + "};")
            elif "," in values:
                emit(f"static const float {name}[]={{ {values} }};")
            else:
                emit(f"static const float {name}={values};")
    if terra:
        return []
    if embedded:
        return song if demo == "Carillon" else []
    # Translate the small foley cue language, preserving event order.
    with (work / "cues.h").open("w") as out:
        for line in (src / "foley.inc").read_text().splitlines():
            line = line.split(";")[0].strip()
            if not line:
                continue
            for pattern, replacement in [
                (r"mov r12d,(.*)", r"t=\1;"),
                (r"add r12d,(.*)", r"t+=\1;"),
                (r"\.(\w+):", r"\1:"),
                (r"cmp r12d,(.*)", r"if(t<\1)"),
                (r"jb \.(\w+)", r"goto \1;"),
                (r"fx (.*)", r"noise(t+\1);"),
                (r"sound (.*)", r"note(t+\1);"),
            ]:
                if re.fullmatch(pattern, line):
                    print(re.sub(pattern, replacement, line), file=out)
                    break
            else:
                raise ValueError(line)

    return []


def adapt(s, name, demo):
    if demo == "Sertao":
        s = s.replace(
            "uniform sampler2D indirect", "uniform highp sampler2D indirect"
        ).replace("uniform sampler2D img", "uniform highp sampler2D img")
        s = (
            s.replace(".126*(i/2-1)", ".126*float(i/2-1)")
            .replace("+l*21.", "+float(l)*21.")
            .replace(".061*l)", ".061*float(l))")
        )
        s = (
            s.replace("part*2.4", "float(part)*2.4")
            .replace("tree*.78", "float(tree)*.78")
            .replace("armId*.223", "float(armId)*.223")
            .replace("+i);", "+float(i));")
            .replace("*armId", "*float(armId)")
            .replace("12./res.y", "12./float(res.y)")
        )
        s = (
            s.replace("bool macro=T>=45.&&T<65.;", "")
            .replace("if(macro)", "if(T>=45.&&T<65.)")
            .replace("textureLod(depth,q,0)", "textureLod(depth,q,0.)")
            .replace("for(int i=3;i<8;", "if(bloom)for(int i=3;i<8;")
        )
    if demo == "Palimpsest" and name == "finish.frag":
        s = s.replace("c=mix(c,paper,.12*", "if(bloom){c=mix(c,paper,.12*").replace(
            "c*=1.-.154", "}c*=1.-.154"
        )

    if demo in ("Carillon", "Palimpsest", "Sertao"):
        s = casts(s)
        if name == "geometry.vert":
            # Reuse each evaluated vertex across the six adjacent triangles.
            s = re.sub(
                r"int cell=gl_VertexID/6,.*?;\n u=.*?;\n v=.*?;",
                """u=float(gl_VertexID%(mesh.y+1))/float(mesh.y);
 v=float(gl_VertexID/(mesh.y+1))/float(mesh.z);""",
                s,
            )
            if demo == "Carillon":
                s = s.replace(
                    "int k=mesh.x,i=gl_InstanceID;",
                    "int k=mesh.x,i=gl_InstanceID; if(k<3)i=activeBells[i];",
                )
                s = "uniform int activeBells[100];\n" + s
    s = s.replace("clockRes", "res").replace(
        "uniform sampler2D depth", "uniform highp sampler2D depth"
    )
    s = re.sub(r"layout\(.*?\)\s*uniform", "uniform", s)
    s = s.replace("sampler2DShadow", "highp sampler2DShadow")
    s = s.replace("textureLod(img,uv,0)", "textureLod(img,uv,0.)").replace(
        "textureLod(img,st,0)", "textureLod(img,st,0.)"
    )
    s = (
        s.replace("res.y/", "float(res.y)/")
        .replace("1.8/res.z", "1.8/float(res.z)")
        .replace("blur*res.y", "blur*float(res.y)")
    )
    s = re.sub(r"\)/mesh\.([yz])", r")/float(mesh.\1)", s)
    if demo == "Hadal" and name == "geometry.vert":
        common, body = s.split("int i=gl_InstanceID;")
        s = (
            common
            + "int i=gl_InstanceID;"
            + re.sub(r"\bi\b(?![!=%])", "float(i)", body).replace(
                "float(float(i)/155)", "float(i/155)"
            )
        )
    if demo == "PaperTiger":
        s = re.sub(r"\bid(?=[+*]\.)|\bid(?=\*[01]\.)|(?<=\+)id\b", "float(id)", s)
    if name == "finish.frag":
        s = "uniform bool bloom;\n" + s.replace(
            "for(int i=2;i<8;", "if(bloom)for(int i=2;i<8;"
        )
        s = s.replace(
            "gl_FragCoord.xy", "vec2(gl_FragCoord.x,float(res.z)-gl_FragCoord.y)"
        )
    if name == "screen.vert":
        # Native readback starts on the bottom row. Canvas starts at the top.
        s = s.replace("1.-p.y", "p.y")
    s = s.replace("float(i)/count", "float(i)/float(count)").replace(
        "float j=i*1.257", "float j=float(i)*1.257"
    )
    if demo == "PaperTiger":
        s = s.replace(
            "int j=k==23?id:id/16;", "float j=float(k==23?id:id/16);"
        ).replace(".6+i,1.64+i", ".6+float(i),1.64+float(i)")
    if demo == "LastTrain":
        s = s.replace("for(int i=0;i<9;i++){", "for(int n=0;n<9;n++){float i=float(n);")
    return s.replace("id+uv.x", "float(id)+uv.x")


def casts(s):
    # Desktop GLSL implicitly promotes integer indices in float expressions.
    s = re.sub(r"\b([ijk])(?=[+*/-](?:\d*\.\d*\b|\.\d+|\d+\.))", r"float(\1)", s)
    s = re.sub(r"(\d*\.\d*[+*/-])([ijk])\b(?![/%]\d)", r"\1float(\2)", s)
    s = re.sub(
        r"(?<!float)\(([ij][/%-]\d+|j-i)\)(?=[*/]\d+\.|\+\.5|[;*])", r"float(\1)", s
    )
    s = (
        s.replace("rnd(float(i)+1.", "rnd(i+1.")
        .replace("random(float(i)+1.", "random(i+1.")
        .replace("*(j-i))", "*float(j-i))")
        .replace("i+dither", "float(i)+dither")
    )
    s = re.sub(r"(\.\d+\*)\(([ij][%/-]\d+)\)", r"\1float(\2)", s).replace(
        "12./res.z", "12./float(res.z)"
    )
    s = (
        s.replace("7.*(i/48)", "7.*float(i/48)")
        .replace("abs(j-11)", "float(abs(j-11))")
        .replace("(i%17-8)*", "float(i%17-8)*")
    )
    s = (
        s.replace("7.*layer", "7.*float(layer)")
        .replace("7.*(i/12)", "7.*float(i/12)")
        .replace("7.*(j/12)", "7.*float(j/12)")
        .replace("i%17-8.5", "float(i%17)-8.5")
    )
    s = (
        s.replace("10.*(j/2)", "10.*float(j/2)")
        .replace("(i%55-27)*", "float(i%55-27)*")
        .replace("(i/2-4)*", "float(i/2-4)*")
    )
    return (
        s.replace("float(i)*3)", "float(i)*3.)")
        .replace(")*64", ")*64.")
        .replace(")*70", ")*70.")
        .replace("i/2*2.4", "float(i/2)*2.4")
    )
