"""Compare EGL export throughput at the same timestamps, camera and resolution."""
import argparse
import subprocess
from time import perf_counter

from build import ROOT, WATER, build


def export(water):
    binary = ROOT / "tmp" / "swell" / f"{water}-fixed" / "build" / "thermocline"
    size = 1280 * 720 * 4
    with subprocess.Popen([binary, "video"], stdout=subprocess.PIPE) as process:
        try:
            for i in range(420):
                if i == 120:
                    start = perf_counter()
                if len(process.stdout.read(size)) != size:
                    raise RuntimeError(f"Truncated frame {i} from {binary}")
            elapsed = perf_counter() - start
        finally:
            process.terminate()
    print(f"{water:8} {300 / elapsed:.2f} fps   {elapsed * 1000 / 300:.2f} ms/frame", flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--compare", nargs=2, default=("original", "spectral"),
                        choices=WATER)
    a, b = parser.parse_args().compare
    for name in (a, b):
        build(name, "fixed")
    for name in (a, b, b, a):
        export(name)
