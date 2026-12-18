"""Assemble a standalone Thermocline experiment in a disposable build tree."""
import argparse
from pathlib import Path
import io
import tarfile
import subprocess

from effects import EFFECTS, apply

WATER = ("original", "spectral", "swell2", *EFFECTS, "swell3")
LAB = Path(__file__).resolve().parent
ROOT = LAB.parents[1]
# Last lab checkpoint before promotion. Keep every variant on the same input.
BASE = "7aa7d62071212b4a8dc038719270d6cdadddb7be"
CAMERA = "    getCamera(t, camPos, camTarget, camRoll, fovDeg);"
FIXED = """    camPos=vec3(1.6,0.072,-2.5); camTarget=camPos+vec3(1.45,-0.13,0.65); camRoll=0.; fovDeg=48.;"""


def build(water, shot):
    out = ROOT / "tmp" / "swell" / f"{water}-{shot}"
    out.mkdir(parents=True, exist_ok=True)
    archive = subprocess.check_output(
        ["git", "archive", BASE + ":Thermocline", "src", "shaders", "tools", "Makefile"],
        cwd=ROOT,
    )
    with tarfile.open(fileobj=io.BytesIO(archive)) as files:
        files.extractall(out, filter="data")
    if water != "original":
        for patch in ("swell.patch", "solar.patch"):
            subprocess.run(["patch", "-s", "--fuzz=0", "-p1", "-i", LAB / patch],
                           cwd=out, check=True)
        compute = (LAB / "sea.comp").read_text()
        include = '#include "spectrum.glsl"\n'
        if compute.count(include) != 1:
            raise ValueError("Expected one spectrum include in sea.comp")
        spectrum = "spectral" if water == "spectral" else "swell2"
        compute = compute.replace(include, (LAB / f"{spectrum}.glsl").read_text())
        if water in (*EFFECTS, "swell3"):
            compute = apply(out, compute, water)
        (out / "shaders" / "sea.comp").write_text(compute)
    if shot != "original":
        path = FIXED if shot == "fixed" else (LAB / "camera.glsl").read_text()
        for shader in ("clouds.frag", "thermocline.frag"):
            file = out / "shaders" / shader
            source = file.read_text()
            if source.count(CAMERA) != 1:
                raise ValueError(f"Camera call changed in {shader}")
            file.write_text(source.replace(CAMERA, CAMERA + "\n" + path))
    subprocess.run(["make", "-Bs"], cwd=out, check=True)
    binary = out / "build" / "thermocline"
    if binary.stat().st_size > 65536:
        raise ValueError(f"{binary} exceeds 64 KiB")
    print(binary)
    return binary


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--water", choices=WATER, default="spectral")
    parser.add_argument("--shot", choices=["original", "fixed", "flight"], default="flight")
    args = parser.parse_args()
    build(args.water, args.shot)
