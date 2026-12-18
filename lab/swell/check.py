"""Compare an ocean frame requested directly with its sequential EGL render."""
import shutil
import subprocess
import tempfile
from pathlib import Path

from build import build
from effects import EFFECTS

FRAME_BYTES = 1280 * 720 * 4
FRAMES = (120, 270)


def frame(binary, index):
    data = subprocess.check_output([binary, str(index)])
    assert len(data) == FRAME_BYTES
    return data


def check_rain(player):
    # Compare the lower cloud deck as the camera crosses the old height cutoff.
    def deck(index):
        rgba = frame(player, index)
        strip = b"".join(rgba[y*5120:y*5120+960*4] for y in range(420, 660))
        return strip[0::4] + strip[1::4] + strip[2::4]

    samples = [deck(i) for i in range(1430, 1434)]
    changes = [sum(abs(x-y) for x, y in zip(a, b)) / len(a)
               for a, b in zip(samples, samples[1:])]
    before, crossing, after = changes
    assert 0 < crossing < 2 * max(before, after), f"Rain discontinuity: {changes}"
    print("PASS: rain continuity at 23.867 s", [round(v, 3) for v in changes])


def check_sun():
    # Isolate the disk without changing atmospheric or cloud scattering.
    player = build("swell3", "flight")
    check_rain(player)
    with tempfile.TemporaryDirectory() as tmp:
        control = Path(tmp) / "control"
        shutil.copytree(player.parents[1], control, ignore=shutil.ignore_patterns("build"))
        shader = control / "shaders/thermocline.frag"
        src = shader.read_text()
        assert src.count("95.*disk") == 1
        shader.write_text(src.replace("95.*disk", "0.*disk"))
        subprocess.run(["make", "-Bs"], cwd=control, check=True)
        dark = control / "build/thermocline"
        assert frame(player, 1065) != frame(dark, 1065), "Solar disk missing in clear sky"
        for index in (1200, 1380, 1500):
            assert frame(player, index) == frame(dark, index), f"Disk leaked at {index}"
    print("PASS: solar disk visible before ingress and fully occulted at 20, 23 and 25 s")


def check():
    samples = {}
    for water in ("swell2", *EFFECTS, "swell3"):
        binary = build(water, "fixed")
        if water == "swell3":
            combined = binary
        samples[water] = [frame(binary, i) for i in FRAMES]
        if water != "swell2":
            for old, new in zip(samples["swell2"], samples[water]):
                assert old[:FRAME_BYTES // 4] == new[:FRAME_BYTES // 4], f"{water}: sky changed"
                assert old[FRAME_BYTES // 2:] != new[FRAME_BYTES // 2:], f"{water}: no water change"
    # Test the combined build away from the opening fade. A history buffer
    # left over from a previous frame would make these byte comparisons fail.
    with subprocess.Popen([combined, "video"], stdout=subprocess.PIPE) as stream:
        try:
            for i in range(max(FRAMES) + 1):
                pixels = stream.stdout.read(FRAME_BYTES)
                assert len(pixels) == FRAME_BYTES
                if i in FRAMES:
                    assert pixels == samples["swell3"][FRAMES.index(i)], f"Seek mismatch at {i}"
        finally:
            stream.terminate()
    print("PASS: sky unchanged, all water variants distinct from baseline, seek matches stream")


if __name__ == "__main__":
    check()
    check_sun()
