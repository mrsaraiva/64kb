"""Compare an ocean frame requested directly with its sequential EGL render."""
import subprocess

from build import build
from effects import EFFECTS

FRAME_BYTES = 1280 * 720 * 4
FRAMES = (120, 270)


def frame(binary, index):
    data = subprocess.check_output([binary, str(index)])
    assert len(data) == FRAME_BYTES
    return data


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
