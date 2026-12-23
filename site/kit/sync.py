#!/usr/bin/env python3
"""Vendor the kit into a demo so that the demo builds on its own.

sync.py <Demo> ...    copy the kit to <Demo>/tools/kit/
sync.py --check ...   report edited copies (exit 1) and outdated ones
"""

import hashlib
import shutil
import sys
from pathlib import Path

KIT = Path(__file__).resolve().parent
ROOT = KIT.parents[1]
FILES = ("cm.asm", "pack.py", "unpack.js")


def manifest(folder):
    return "".join(
        f"{hashlib.sha256((folder / name).read_bytes()).hexdigest()}  {name}\n"
        for name in FILES
        if (folder / name).is_file()
    )


def main(args):
    check = "--check" in args
    demos = [a for a in args if a != "--check"]
    if not demos:
        sys.exit(__doc__)
    failed = False
    for name in demos:
        demo = ROOT / name
        if not (demo / "Makefile").is_file():
            sys.exit(f"{name}: not a demo directory")
        target = demo / "tools" / "kit"
        if check:
            listed = target / "SHA256SUMS"
            if not listed.is_file() or listed.read_text() != manifest(target):
                failed = True
                print(f"{name}: kit missing or edited in place")
            elif listed.read_text() != manifest(KIT):
                print(f"{name}: intact, older than site/kit")
            else:
                print(f"{name}: up to date")
            continue
        target.mkdir(parents=True, exist_ok=True)
        for file in FILES:
            shutil.copyfile(KIT / file, target / file)
        (target / "SHA256SUMS").write_text(manifest(target))
        print(f"{name}: kit copied to {target.relative_to(ROOT)}")
    sys.exit(failed)


if __name__ == "__main__":
    main(sys.argv[1:])
