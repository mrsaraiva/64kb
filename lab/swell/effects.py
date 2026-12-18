"""Compose the four independent native water studies over Swell II."""
from pathlib import Path

HERE = Path(__file__).resolve().parent
EFFECTS = ("foam", "shadow", "filter", "transmission")


def source(name):
    return (HERE / (name + ".glsl")).read_text()


def change(text, before, after):
    if text.count(before) != 1:
        raise ValueError(f"Expected one occurrence of {before!r}")
    return text.replace(before, after)


def history(out, compute):
    # FFT rows and columns for 11 fields, then one workgroup per foam row.
    gpu = out / "src/gpu.asm"
    asm = change(gpu.read_text(), "mov r9d,3\n", "mov r9d,12\n")
    asm = change(asm, "mov esi,3\n", """mov esi,11
    cmp ebx,2
    jne .dispatch
    mov esi,1
.dispatch:
""")
    asm = change(asm, "cmp ebx,2\n    jl .sea_pass", "cmp ebx,3\n    jl .sea_pass")
    gpu.write_text(asm)
    compute = change(compute, "vec2 k=vec2", """float age=.18*float(max(0,p.z-2));
    if(p.z>2)p.z=0;
    vec2 k=vec2""")
    compute = change(compute, "-clockTime*sqrt", "-(clockTime-age)*sqrt")
    compute = change(compute, "void main(){", source("history") + "void main(){")
    return change(compute, "if(axis>0)", "if(axis==2){history(p.xy);return;}\n    if(axis>0)")


def apply(out, compute, effect):
    active = EFFECTS if effect == "swell3" else (effect,)
    file = out / "shaders/thermocline.frag"
    shader = file.read_text()

    def insert(anchor, snippet):
        nonlocal shader
        shader = change(shader, anchor, snippet + anchor)

    shader = change(shader, "out float level)", "out float level,out vec2 material)")
    insert("    level=wave", "    material=u;\n")
    shader = change(shader, "float fold,h; vec3 n=slope(oceanPos.xz,maxDist,fold,h);",
                    "float fold,h; vec2 material; vec3 n=slope(oceanPos.xz,maxDist,fold,h,material);")
    if "foam" in active:
        compute = history(out, compute)
        start = shader.index("            vec2 q=oceanPos.xz")
        end = shader.index("            vec3 foamCol=", start)
        shader = shader[:start] + source("foam") + shader[end:]
    if "filter" in active:
        insert("            n = normalize(mix(n, surfN", source("filter"))
        # Limit grazing-angle aliasing with the average unresolved slope.
        insert("            vec3 reflDir = reflect", """            float glancing=smoothstep(.004,.045,foot);
            fresnel=mix(fresnel,.32+.32*pow(1.-NdotV,2.),.17*glancing);
""")
        insert("            float a2=a*a", "            a=sqrt(a*a+.34*variance);\n")
    if "shadow" in active or "transmission" in active:
        insert("float gap(vec3", source("visibility"))
        insert("            float rim=pow(clamp(dot(rd,sunDir)",
               "            float dz=dot(surfN,sunDir),visibility=1.;\n")
    if "shadow" in active:
        insert("            float rim=pow(clamp(dot(rd,sunDir)", source("shadow"))
        shader = change(shader, "sunCol*L*.4", "sunCol*L*.4*visibility")
    if "transmission" in active:
        insert("            vec3 foamCol=", source("transmission"))
    file.write_text(shader)
    return compute
