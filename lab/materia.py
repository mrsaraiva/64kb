"""Build a temporary Sertão variant for three moving-light material studies."""
import argparse
from pathlib import Path
from shutil import copytree, copy2
from subprocess import PIPE, Popen, run
from tempfile import TemporaryDirectory

SOURCE = Path(__file__).resolve().parents[1] / "Sertao"

CAMERA = """
 float phase=fract(t/5.);
 float turn=(phase-.5)*.91;
 sun=normalize(vec3(cos(phase*4.-2.),.52,sin(phase*4.-2.)));
 if(t<5.){
  aim=land(vec2(-4.19,.29))+.23*Y;
  eye=aim+1.56*polar(turn)+Y*.58;
  lens=2.41;
 }else if(t<10.){
  aim=bud+vec3(-.095,.0,.053);
  eye=aim+polar(-.66+turn*.55)*.76+Y*.016;
  lens=3.36;
 }else{
  aim=vec3(-116,16.3,-46);
  eye=aim+polar(turn*.61)*65.-Y*2.;
  lens=3.29;
 }
 focus=length(eye-aim);
 L=sun;
"""


def change(path, old, new):
    code = path.read_text()
    if code.count(old) != 1:
        raise ValueError(f"Check {path.name} for {old}")
    path.write_text(code.replace(old, new))


def build(folder):
    copy2(SOURCE / "Makefile", folder)
    for name in ("src", "scripts"):
        copytree(SOURCE / name, folder / name, dirs_exist_ok=True)
    src = folder / "src"
    change(src / "main.asm", "%define FRAMES 4800", "%define FRAMES 900")
    change(src / "geometry.vert", "void camera(){", "vec3 polar(float);\nvoid camera(){")
    change(src / "geometry.vert", " F=normalize(aim-eye);", CAMERA + " F=normalize(aim-eye);")
    change(src / "geometry.vert", " if(k==80){", """
 bool keep=T<5.?(k==63||k==0):T<10.?(k==64||k==20||k==33||k==21||k==22||k==34):(k==65&&i==0);
 if(!keep&&k!=80){hide();return;}
 if(k==80){""")
    frag = src / "shade.frag"
    code = frag.read_text()
    sky = code.index(" if(mat==80){")
    surface = code.index(" vec3 v=normalize(eye-p)", sky)
    change(frag, code[sky:surface], " if(mat==80){hdr=vec4(.083,.098,.114,0);return;}\n")
    change(frag, "float wrap=mat==1?", "direct=vec3(.93,.89,.83);float wrap=mat==1?")
    change(frag, "  if((mat==1||mat==28)&&T<19.)c*=.21;", "")
    change(frag, "hdr=vec4(c,coc*(dist-focus)/dist);", "hdr=vec4(c,0);")
    run(["make", "-s"], cwd=folder, check=True)
    return folder / "build/sertao"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument("--uhd", action="store_true")
    args = parser.parse_args()
    size = "3840x2160" if args.uhd else "1280x720"
    with TemporaryDirectory() as tmp:
        exe = build(Path(tmp))
        with Popen([exe, "video"] + (["4k"] if args.uhd else []), stdout=PIPE) as player:
            run(["ffmpeg", "-v", "error", "-n", "-f", "rawvideo", "-pix_fmt", "bgra",
                 "-s", size, "-r", "60", "-i", "-", "-c:v", "libx264", "-crf", "14",
                 "-pix_fmt", "yuv420p", "-movflags", "+faststart", args.output],
                stdin=player.stdout, check=True)
            if player.wait():
                raise RuntimeError("Study renderer failed")


if __name__ == "__main__":
    main()
