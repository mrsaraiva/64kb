#!/usr/bin/env python3
"""Automated 64 KiB Demo Submission Judge.

Runs locally (`python3 site/judge.py --demo Thermocline`) or in GitHub Actions
(`python3 site/judge.py --pr-base origin/main --build-native --scorecard scorecard.md`).
"""

import argparse
import json
import pathlib
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
CATALOG_PATH = ROOT / "site" / "catalog.json"
DIST_DIR = ROOT / "site" / "dist"
LIMIT_BYTES = 65536

VALID_CATEGORIES = {"cinematic", "retro-hw", "pixel-worlds", "graphic-art"}
VALID_TRACKS = {"pure-asm", "native-64k", "web-64k"}
FORBIDDEN_INFRA_PREFIXES = (
    ".github/",
    "site/build.py",
    "site/judge.py",
    "site/gallery/",
    "site/engines/",
    "site/kit/",
    "site/test.cjs",
)
ALLOWED_PURE_ASM_LIBS = {
    "libSDL2-2.0.so.0",
    "libEGL.so.1",
    "libGL.so.1",
    "libc.so.6",
    "libgomp.so.1",
}


def run(cmd, cwd=None):
    return subprocess.run(cmd, cwd=cwd, text=True, capture_output=True)


def detect_pr_changes(base_ref):
    res = run(["git", "diff", "--name-only", f"{base_ref}...HEAD"], cwd=ROOT)
    if res.returncode != 0:
        raise RuntimeError(f"git diff failed: {res.stderr.strip()}")
    files = [f.strip() for f in res.stdout.splitlines() if f.strip()]
    forbidden = [
        f for f in files if any(f.startswith(p) for p in FORBIDDEN_INFRA_PREFIXES)
    ]
    demos = sorted(
        {
            f.split("/", 1)[0]
            for f in files
            if "/" in f
            and f.split("/", 1)[0] not in ("site", "docs", ".github", "tmp")
            and (ROOT / f.split("/", 1)[0]).is_dir()
        }
    )
    return files, forbidden, demos


def validate_catalog(entries):
    errors = []
    seen_dirs = set()
    seen_ids = set()
    for idx, item in enumerate(entries):
        d = item.get("dir", f"#{idx}")
        if d in seen_dirs:
            errors.append(f"Duplicate catalog dir: {d}")
        seen_dirs.add(d)

        item_id = str(item.get("id", ""))
        if not item_id or item_id in seen_ids:
            errors.append(f"{d}: missing or duplicate id '{item_id}'")
        seen_ids.add(item_id)

        for field in (
            "dir",
            "title",
            "id",
            "hero",
            "thumb",
            "seconds",
            "grid",
            "cover",
            "genre",
            "description",
            "category",
            "track",
            "tags",
            "author",
            "year",
        ):
            if field not in item:
                errors.append(f"{d}: missing required field '{field}'")

        if item.get("category") not in VALID_CATEGORIES:
            errors.append(
                f"{d}: invalid category '{item.get('category')}' (allowed: {sorted(VALID_CATEGORIES)})"
            )
        if item.get("track") not in VALID_TRACKS:
            errors.append(
                f"{d}: invalid track '{item.get('track')}' (allowed: {sorted(VALID_TRACKS)})"
            )
        if not isinstance(item.get("tags"), list) or not item["tags"]:
            errors.append(f"{d}: 'tags' must be a non-empty list")

        if not isinstance(item.get("webgpu", False), bool):
            errors.append(f"{d}: 'webgpu' must be true or false")

        if "youtube" in item:
            yt = item["youtube"]
            if not isinstance(yt, str) or not yt.startswith(
                ("https://youtu.be/", "https://www.youtube.com/", "https://youtube.com/")
            ):
                errors.append(
                    f"{d}: 'youtube' must be a valid https://youtube.com or https://youtu.be URL"
                )

        ext = ".jpg" if item.get("film") else ".png"
        for key in ("hero", "thumb"):
            art = ROOT / d / "docs" / f"{item.get(key, '')}{ext}"
            if not art.is_file():
                errors.append(f"{d}: missing artwork {art.relative_to(ROOT)}")
    return errors


def find_native_binary(demo_dir):
    bdir = demo_dir / "build"
    if not bdir.is_dir():
        return None
    bins = [
        p
        for p in sorted(bdir.iterdir())
        if p.is_file() and (p.stat().st_mode & 0o111) and not p.suffix
    ]
    return bins[0] if bins else None


def check_demo(item, build_native=False):
    d = item["dir"]
    track = item["track"]
    demo_dir = ROOT / d
    checks = []
    failed = False

    def record(name, ok, detail):
        nonlocal failed
        if not ok:
            failed = True
        checks.append((name, ok, detail))

    # 1. Pure ASM source hygiene
    if track == "pure-asm":
        src_dir = demo_dir / "src"
        c_files = (
            sorted(
                str(p.relative_to(ROOT))
                for p in src_dir.rglob("*")
                if p.is_file() and p.suffix in (".c", ".h", ".cc", ".cpp")
            )
            if src_dir.is_dir()
            else []
        )
        record(
            "Pure ASM source hygiene",
            len(c_files) == 0,
            "0 C/C++ files in src/" if not c_files else f"Found C/H files: {c_files}",
        )

    # 2. Native binary check (pure-asm / native-64k)
    if track in ("pure-asm", "native-64k"):
        if build_native:
            res = run(["make", "-C", str(demo_dir), "check"])
            record(
                "Native `make check`",
                res.returncode == 0,
                "passed"
                if res.returncode == 0
                else (res.stderr.strip() or res.stdout.strip())[-240:],
            )

        binary = find_native_binary(demo_dir)
        if binary is None:
            record(
                "Native ELF <= 64 KiB",
                False,
                f"No executable found in {d}/build/ (run make -C {d})",
            )
        else:
            sz = binary.stat().st_size
            record(
                "Native ELF <= 64 KiB",
                sz <= LIMIT_BYTES,
                f"{sz:,} / {LIMIT_BYTES:,} bytes ({LIMIT_BYTES - sz:+,} B)",
            )
            if track == "pure-asm":
                rd = run(["readelf", "-d", str(binary)])
                needed = []
                for line in rd.stdout.splitlines():
                    if "(NEEDED)" in line and "[" in line and "]" in line:
                        needed.append(line.split("[", 1)[1].split("]", 1)[0])
                disallowed = [lib for lib in needed if lib not in ALLOWED_PURE_ASM_LIBS]
                record(
                    "Pure ASM dynamic libs",
                    len(disallowed) == 0 and "libm.so.6" not in needed,
                    ", ".join(needed) if not disallowed else f"Disallowed: {disallowed}",
                )

    # 3. Standalone Web HTML check. Each edition has its own 64 KiB budget.
    editions = [("Web HTML", f"{d}.html")]
    if item.get("webgpu"):
        editions.append(("WebGPU HTML", f"{d}.webgpu.html"))
    for label, filename in editions:
        html_path = DIST_DIR / filename
        if not html_path.is_file():
            record(
                f"{label} <= 64 KiB",
                False,
                f"Missing {html_path.relative_to(ROOT)} (run cd site && python3 build.py)",
            )
            continue
        hsz = html_path.stat().st_size
        record(
            f"{label} <= 64 KiB",
            hsz <= LIMIT_BYTES,
            f"{hsz:,} / {LIMIT_BYTES:,} bytes ({LIMIT_BYTES - hsz:+,} B)",
        )

    return not failed, checks


def main():
    parser = argparse.ArgumentParser(description="64 KiB Demo Submission Judge")
    parser.add_argument("--demo", action="append", help="Demo directory to judge")
    parser.add_argument("--all", action="store_true", help="Judge all catalog demos")
    parser.add_argument("--pr-base", help="Git base ref for PR scope + demo detection")
    parser.add_argument(
        "--build-native",
        action="store_true",
        help="Run `make -C <Demo> check` before checking native binary",
    )
    parser.add_argument("--scorecard", help="Write Markdown scorecard to this file")
    args = parser.parse_args()

    entries = json.loads(CATALOG_PATH.read_text())
    by_dir = {e["dir"]: e for e in entries}

    overall_ok = True
    lines = ["## 64 KiB Submission Judge Scorecard", ""]

    # PR scope check
    target_demos = list(args.demo or [])
    if args.pr_base:
        files, forbidden, touched_demos = detect_pr_changes(args.pr_base)
        if forbidden:
            overall_ok = False
            lines.append(
                f"- ❌ **PR Scope:** Submission PR modifies protected infra files: `{', '.join(forbidden)}`"
            )
        else:
            lines.append(
                f"- ✅ **PR Scope:** Clean ({len(files)} file(s) changed, 0 infra files touched)"
            )
        if not target_demos:
            target_demos = touched_demos

    # Catalog schema check
    cat_errors = validate_catalog(entries)
    if cat_errors:
        overall_ok = False
        lines.append("- ❌ **Catalog Schema (`site/catalog.json`):**")
        for err in cat_errors:
            lines.append(f"  - {err}")
    else:
        lines.append(
            f"- ✅ **Catalog Schema:** Valid ({len(entries)} demos, all categories/tracks/artwork verified)"
        )

    if args.all:
        target_demos = [e["dir"] for e in entries]

    for d in target_demos:
        lines.append("")
        if d not in by_dir:
            overall_ok = False
            lines.append(f"### ❌ `{d}` — missing entry in `site/catalog.json`")
            continue
        item = by_dir[d]
        ok, checks = check_demo(item, build_native=args.build_native)
        if not ok:
            overall_ok = False
        icon = "✅" if ok else "❌"
        lines.append(
            f"### {icon} {item['title']} (`{d}` · track `{item['track']}` · category `{item['category']}`)"
        )
        lines.append("| Check | Status | Details |")
        lines.append("|---|---|---|")
        for name, passed, detail in checks:
            lines.append(f"| {name} | {'✅ PASS' if passed else '❌ FAIL'} | {detail} |")

    lines.append("")
    lines.append(
        "**Verdict:** "
        + ("✅ **READY FOR MAINTAINER REVIEW**" if overall_ok else "❌ **CHANGES REQUESTED**")
    )
    report = "\n".join(lines) + "\n"
    print(report)

    if args.scorecard:
        pathlib.Path(args.scorecard).write_text(report)

    sys.exit(0 if overall_ok else 1)


if __name__ == "__main__":
    main()
