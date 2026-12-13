"""Measure light from outside Sertão's camera frustum with a paired render."""
from pathlib import Path
from shutil import copytree, copy2
from subprocess import check_output, run
from tempfile import TemporaryDirectory

source = Path(__file__).resolve().parents[1] / "Sertao"


def patch(file, old, new, expected=1):
    text = file.read_text()
    if text.count(old) != expected:
        raise RuntimeError(f"Review instrumentation in {file.name} for {old!r}")
    file.write_text(text.replace(old, new))


def render(root, frame):
    return check_output([root / "build/sertao", str(frame)])


def main():
    run(["make", "-s"], cwd=source, check=True)
    with TemporaryDirectory() as folder:
        test = Path(folder)
        copy2(source / "Makefile", test)
        copytree(source / "scripts", test / "scripts")
        copytree(source / "src", test / "src")
        vert = test / "src/geometry.vert"
        frag = test / "src/shade.frag"
        # Keep atlas depth, shadows and visible geometry identical. Only mute
        # radiance at texels projected beyond the camera, including behind it.
        patch(vert, "out vec3 world,norm;", "out vec3 world,norm,viewPos;")
        patch(vert, "vec3 pt=project(p);", "vec3 pt=project(p);viewPos=pt;")
        patch(frag, "in vec3 world,norm,shadow;", "in vec3 world,norm,shadow,viewPos;")
        patch(frag, "atlas(p).z);return;}",
              "atlas(p).z);if(max(abs(viewPos.x),abs(viewPos.y))>viewPos.z)"
              "hdr.rgb=vec3(0);return;}", 2)
        run(["make", "-s"], cwd=test, check=True)
        for frame in (321, 915, 1510, 2270, 3632, 4340):
            full = render(source, frame)
            muted = render(test, frame)
            if len(full) != len(muted) or len(full) != 1280 * 720 * 4:
                raise RuntimeError("Unexpected BGRA frame size")
            delta = [a - b for a, b in zip(full[2::4], muted[2::4])]
            count = sum(d >= 3 for d in delta)
            print(f"{frame:4d}   red gain >= 3/255 at {count:6d} pixels   max {max(delta)}")
            if frame == 915 and count < 100:
                raise RuntimeError("No measurable off-camera light on the cactus shot")
            if frame == 2270 and full != muted:
                raise RuntimeError("The night control changed")


if __name__ == "__main__":
    main()
