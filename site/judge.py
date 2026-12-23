#!/usr/bin/env python3
"""Automated 64 KiB Demo Submission Judge.

Runs locally (`python3 site/judge.py --demo Thermocline`) or in GitHub Actions
(`python3 site/judge.py --pr-base origin/main --build-native --scorecard scorecard.md`).

The web scan reads the files without running them. `--verify-web` also plays
the demos offline in Chromium, and `--verify-zip` rebuilds the source archive.
"""

import argparse
import base64
import importlib.util
import json
import os
import pathlib
import re
import shutil
import subprocess
import sys
import tempfile
import zipfile
import zlib
from concurrent.futures import ThreadPoolExecutor

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = ROOT / "site"
CATALOG_PATH = SITE / "catalog.json"
DIST_DIR = SITE / "dist"
LIMIT_BYTES = 65536

VALID_CATEGORIES = {"cinematic", "retro-hw", "pixel-worlds", "graphic-art"}
VALID_TRACKS = {"pure-asm", "native-64k", "web-64k"}
FORBIDDEN_INFRA_PREFIXES = (
    ".github/",
    "Makefile",
    "site/build.py",
    "site/judge.py",
    "site/gallery/",
    "site/engines/",
    "site/kit/",
    "site/worker/",
    "site/test.cjs",
    "site/check-thermocline.cjs",
)
ALLOWED_PURE_ASM_LIBS = {
    "libSDL2-2.0.so.0",
    "libEGL.so.1",
    "libGL.so.1",
    "libc.so.6",
}
# Perihelion ray traces on the CPU and shares its rows between OpenMP threads.
EXTRA_LIBS = {"Perihelion": {"libgomp.so.1"}}
C_SUFFIXES = {".c", ".h", ".cc", ".hh", ".cpp", ".hpp", ".cxx", ".hxx"}

# A player embeds everything, so any absolute URL or loaded file is an error.
# These namespace names look like URLs, but browsers never request them.
NAMESPACES = re.compile(
    r"http://www\.w3\.org/(?:2000/svg|1999/xhtml|1999/xlink|1998/Math/MathML)\b"
)
EMBEDDED = r"(?!\s*[\"'`]?\s*(?:data:|blob:|#))"
WEB_RULES = (
    ("external URL", re.compile(r"\b(?:https?|wss?|ftp)://[^\s\"'`<>)]*", re.I)),
    ("external URL", re.compile(r"(?:[\"'`=(]\s*)//[\w-]+(?:\.[\w-]+)+[^\s\"'`<>)]*")),
    (
        "loaded file",
        re.compile(
            r"<(?:script|link|img|iframe|audio|video|source|track|object|embed|image|use)\b"
            r"[^>]*?\s(?:src|srcset|href|data|poster)\s*=" + EMBEDDED + r"[^>]*",
            re.I,
        ),
    ),
    ("loaded file", re.compile(r"\.(?:src|href)\s*=\s*(?=[\"'`])" + EMBEDDED + r".{0,60}")),
    ("loaded file", re.compile(r"\burl\(" + EMBEDDED + r"[^)]*\)|@import\b.{0,60}")),
    (
        "network API",
        re.compile(
            r"(?<![\w.])(?:window\.|self\.|globalThis\.)?"
            r"(?:fetch|import|importScripts)\s*\(" + EMBEDDED + r".{0,60}"
        ),
    ),
    (
        "network API",
        re.compile(
            r"\b(?:XMLHttpRequest|WebSocket|WebSocketStream|WebTransport|EventSource"
            r"|RTCPeerConnection|sendBeacon|serviceWorker)\b"
        ),
    ),
    ("network API", re.compile(r"^\s*import\s+[\w{*\"'].*", re.M)),
)
UNPACK_LIMIT = 1 << 26

sys.dont_write_bytecode = True  # Leave no __pycache__ in the demos.


def run(cmd, cwd=None, env=None, timeout=None):
    try:
        return subprocess.run(
            cmd, cwd=cwd, env=env, timeout=timeout, text=True, capture_output=True
        )
    except subprocess.TimeoutExpired:
        return subprocess.CompletedProcess(cmd, 124, "", f"timed out after {timeout} s")


def tail(res, size=240):
    return (res.stderr.strip() or res.stdout.strip())[-size:]


def load_module(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def detect_pr_changes(base_ref):
    # Without --no-renames, moving a protected file would only list its new path.
    res = run(
        ["git", "diff", "--name-only", "--no-renames", "-z", f"{base_ref}...HEAD"],
        cwd=ROOT,
    )
    if res.returncode != 0:
        raise RuntimeError(f"git diff failed: {res.stderr.strip()}")
    files = [f for f in res.stdout.split("\0") if f]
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


def is_elf(path):
    if not path.is_file():
        return False
    with path.open("rb") as file:
        return file.read(4) == b"\x7fELF"


def makefile_players(demo_dir):
    """Return the build/ files that the Makefile's `all` target asks for."""
    makefile = demo_dir / "Makefile"
    if not makefile.is_file():
        return []
    text = makefile.read_text().replace("\\\n", " ")
    names = dict(re.findall(r"^(\w+)[ \t]*[:?]?=[ \t]*(.*?)[ \t]*$", text, re.M))
    rule = re.search(r"^all[ \t]*:(?!=)([^#;\n]*)", text, re.M)
    if not rule:
        return []
    goals = rule[1]
    for _ in range(8):
        goals = re.sub(r"\$[({](\w+)[)}]", lambda m: names.get(m[1], ""), goals)
    return [demo_dir / g for g in goals.split() if g.startswith("build/")]


def find_native_binary(demo_dir):
    """Return the shipped player, or None and the reason.

    build/ may also hold lab binaries, so never take the first executable.
    """
    players = makefile_players(demo_dir)
    named = demo_dir / "build" / demo_dir.name.lower()
    if players:
        player = named if named in players else players[0]
        if is_elf(player):
            return player, ""
        return None, f"The Makefile builds {player.relative_to(ROOT)}, which is not an ELF file"
    if is_elf(named):
        return named, ""
    build = demo_dir / "build"
    found = sorted(p for p in build.glob("*") if p.suffix != ".o" and is_elf(p))
    if len(found) == 1:
        return found[0], ""
    if found:
        return None, "Ambiguous player: " + ", ".join(p.name for p in found)
    return None, "No ELF file in build/"


def check_libraries(demo, binary):
    """List the NEEDED libraries. Extra ones are allowed per demo, by name."""
    res = run(["readelf", "-d", str(binary)], env={**os.environ, "LC_ALL": "C"})
    if res.returncode != 0:
        return False, f"readelf failed: {tail(res)}"
    needed = re.findall(r"\(NEEDED\).*\[(.+?)\]", res.stdout)
    extra = EXTRA_LIBS.get(demo, set())
    disallowed = [n for n in needed if n not in ALLOWED_PURE_ASM_LIBS | extra]
    if disallowed:
        return False, f"Disallowed: {', '.join(disallowed)}"
    detail = ", ".join(needed) or "none"
    used = sorted(extra.intersection(needed))
    if used:
        detail += f" (exception for {demo}: {', '.join(used)})"
    return True, detail


def check_kit_copy(demo_dir):
    """Check the demo's kit against its manifest. An older, intact copy passes."""
    res = run([sys.executable, str(SITE / "kit" / "sync.py"), "--check", demo_dir.name])
    detail = (res.stdout.strip() or tail(res)).removeprefix(demo_dir.name + ": ")
    return res.returncode == 0, detail


def check_kit_stream(demo_dir, binary):
    """Decode the shaders inside the ELF, then encode them to the same bytes."""
    includes = [
        p for p in (demo_dir / "build").glob("*.inc") if "cm_packed:" in p.read_text()
    ]
    if not includes:
        return False, "No packed stream in build/ (run make)"
    kit = load_module("demo_kit", demo_dir / "tools" / "kit" / "pack.py")
    sources = total = 0
    for include in includes:
        text = include.read_text()
        packed = include.with_suffix(".cm").read_bytes()
        size, bits = (
            int(re.search(rf"%define {key} (\d+)", text)[1]) for key in ("CM_LEN", "CM_BITS")
        )
        if packed not in binary.read_bytes():
            return False, f"{include.stem}.cm is not in {binary.name} (stale build?)"
        data = kit._code(packed, 256, 4, bits, size=size)
        if kit._code(data, 256, 4, bits) != packed:
            return False, f"{include.stem}.cm does not survive a round trip"
        parts = data.split(b"\0")
        if parts.pop() or not all(b"main" in part and part.isascii() for part in parts):
            return False, f"{include.stem}.cm does not decode to shader sources"
        sources += len(parts)
        total += len(packed)
    return True, f"{sources} shaders, {total:,} bytes in the ELF, decoded and re-encoded"


def web_layers(text):
    """Yield a page and every compressed page or shader set embedded in it."""
    yield text
    for blob in re.findall(r"[A-Za-z0-9+/]{64,}={0,2}", text):
        try:
            data = base64.b64decode(blob, validate=True)
            # wbits 47 accepts gzip and zlib headers.
            inner = zlib.decompressobj(47).decompress(data, UNPACK_LIMIT)
        except (ValueError, zlib.error):
            continue
        yield from web_layers(inner.decode("utf-8", "replace"))
    # cm_page() from the kit: base-122 digits in a template literal.
    cm = re.search(r"const D=`([^`]+)`,S=(\d+),H=(\d+)", text)
    if cm and int(cm[2]) <= UNPACK_LIMIT:
        kit = load_module("site_kit", SITE / "kit" / "pack.py")
        digits = {chr(c): i for i, c in enumerate(kit.ALPHABET)}
        data = bytes(digits.get(c, 0) for c in cm[1])
        page = kit._code(data, len(digits), 5, int(cm[3]), size=int(cm[2]))
        yield from web_layers(page.decode("utf-8", "replace"))


def scan_web(text):
    """Return what a standalone page would load from outside its own file."""
    found = []
    player = False
    for layer in web_layers(text):
        player = player or 'id="screenGl"' in layer
        # A link in a whole-line comment is harmless. Leave other text alone,
        # because "//" also occurs inside strings.
        layer = re.sub(r"^[ \t]*//.*$", "", layer, flags=re.M).replace("\\/", "/")
        layer = NAMESPACES.sub("", layer)
        for label, rule in WEB_RULES:
            for match in rule.finditer(layer):
                item = f"{label}: {' '.join(match[0].split())[:80]}"
                if item not in found:
                    found.append(item)
    if not player:
        found.append("cannot unpack the player, so its contents were not checked")
    return found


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
                if p.is_file() and p.suffix.lower() in C_SUFFIXES
            )
            if src_dir.is_dir()
            else []
        )
        record(
            "Pure ASM source hygiene",
            len(c_files) == 0,
            "0 C/C++ files in src/"
            if not c_files
            else f"Found C/C++ files: {', '.join(c_files)}",
        )

    # 2. Native binary check (pure-asm / native-64k)
    if track in ("pure-asm", "native-64k"):
        if build_native:
            res = run(["make", "-C", str(demo_dir), "check"])
            record(
                "Native `make check`",
                res.returncode == 0,
                "passed" if res.returncode == 0 else tail(res),
            )

        binary, reason = find_native_binary(demo_dir)
        if binary is None:
            record(
                "Native ELF <= 64 KiB",
                False,
                f"{reason} (run make -C {d})",
            )
        else:
            sz = binary.stat().st_size
            record(
                "Native ELF <= 64 KiB",
                sz <= LIMIT_BYTES,
                f"`{binary.relative_to(ROOT)}`: {sz:,} / {LIMIT_BYTES:,} bytes "
                f"({LIMIT_BYTES - sz:+,} B)",
            )
            if track == "pure-asm":
                record("Pure ASM dynamic libs", *check_libraries(d, binary))

        # 3. Vendored shader kit
        makefile = demo_dir / "Makefile"
        packs = makefile.is_file() and "tools/kit/pack.py" in makefile.read_text()
        if packs and binary is not None:
            try:
                record("Kit shader round trip", *check_kit_stream(demo_dir, binary))
            except Exception as err:
                record("Kit shader round trip", False, f"{type(err).__name__}: {err}")

    if (demo_dir / "tools" / "kit").is_dir():
        record("Kit copy intact", *check_kit_copy(demo_dir))

    # 4. Standalone Web HTML check. Each edition has its own 64 KiB budget.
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
        found = scan_web(html_path.read_text(errors="replace"))
        record(
            f"{label} is self-contained",
            not found,
            "; ".join(found[:5]) or "0 external URLs, loaded files or network APIs",
        )

    return not failed, checks


def verify_web(demos):
    """Play the demos offline in Chromium. Set CHROME, NODE_PATH and GPU as needed."""
    chrome = os.environ.get("CHROME") or next(
        filter(
            None,
            map(shutil.which, ("google-chrome", "chromium", "chromium-browser")),
        ),
        None,
    )
    if not shutil.which("node") or not chrome:
        return False, "Needs node and Chromium (set CHROME to its path)"
    env = {**os.environ, "CHROME": chrome, "DEMOS": ",".join(demos)}
    # Sertao takes six minutes on four desktop cores without a GPU.
    limit = 900 + 300 * len(demos)
    res = run(["node", str(SITE / "test.cjs")], env=env, timeout=limit)
    if res.returncode != 0:
        return False, tail(res, 600)
    renderer = "GPU" if env.get("GPU") else "SwiftShader"
    return True, f"{len(demos)} demo(s) played offline ({renderer})"


def verify_zip(entries):
    """Rebuild every player from the source archive in a temporary directory."""
    archive = DIST_DIR / "64kb-source.zip"
    if not archive.is_file():
        return False, f"Missing {archive.relative_to(ROOT)}"
    with tempfile.TemporaryDirectory(prefix="64kb-zip-") as folder:
        root = pathlib.Path(folder)
        with zipfile.ZipFile(archive) as source:
            source.extractall(root)
        native = [e["dir"] for e in entries if e["track"] != "web-64k"]
        with ThreadPoolExecutor(os.cpu_count()) as pool:
            jobs = [pool.submit(run, ["make", "-C", str(root / d), "all"]) for d in native]
            web = pool.submit(run, [sys.executable, "build.py"], root / "site")
        problems = [
            f"{d}: make failed: {tail(job.result(), 120)}"
            for d, job in zip(native, jobs)
            if job.result().returncode != 0
        ]
        if web.result().returncode != 0:
            problems.append(f"build.py failed: {tail(web.result(), 120)}")
        pairs = [
            (DIST_DIR / name, root / "site" / "dist" / name)
            for e in entries
            for name in [e["dir"] + ".html"] + [e["dir"] + ".webgpu.html"] * e.get("webgpu", False)
        ]
        for d in native:
            binary, _ = find_native_binary(ROOT / d)
            if binary:
                pairs.append((binary, root / binary.relative_to(ROOT)))
        for ours, rebuilt in pairs:
            if not ours.is_file() or not rebuilt.is_file():
                problems.append(f"{ours.name}: missing")
            elif ours.read_bytes() != rebuilt.read_bytes():
                problems.append(f"{ours.name}: differs from the rebuilt file")
        if problems:
            return False, "; ".join(problems[:5])
        return True, f"{len(pairs)} players rebuilt byte for byte"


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
    parser.add_argument(
        "--verify-web",
        action="store_true",
        help="Play the judged demos offline with site/test.cjs",
    )
    parser.add_argument(
        "--verify-zip",
        action="store_true",
        help="Rebuild all players from 64kb-source.zip and compare them",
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
        try:
            files, forbidden, touched_demos = detect_pr_changes(args.pr_base)
        except RuntimeError as err:
            files, forbidden, touched_demos = [], [], []
            overall_ok = False
            lines.append(f"- ❌ **PR Scope:** {err}")
        if forbidden:
            overall_ok = False
            lines.append(
                f"- ❌ **PR Scope:** Submission PR modifies protected infra files: `{', '.join(forbidden)}`"
            )
        elif files:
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
            detail = " ".join(detail.replace("|", "\\|").split())
            lines.append(f"| {name} | {'✅ PASS' if passed else '❌ FAIL'} | {detail} |")

    known = [d for d in target_demos if d in by_dir]
    extra = []
    if args.verify_web and known:
        extra.append(("Offline playback", *verify_web(known)))
    if args.verify_zip:
        extra.append(("Source archive", *verify_zip(entries)))
    if extra:
        lines.append("")
    for name, passed, detail in extra:
        overall_ok = overall_ok and passed
        lines.append(f"- {'✅' if passed else '❌'} **{name}:** {' '.join(detail.split())}")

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
