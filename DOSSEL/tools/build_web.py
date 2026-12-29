#!/usr/bin/env python3
"""Standalone WebGL 2 + WASM builder and verifier for DOSSEL.html.

Reads site/gallery/player.html read-only and writes ONLY inside DOSSEL/build/
(DOSSEL/build/DOSSEL.html and DOSSEL/build/DOSSEL.wasm), never modifying site/.
"""

import base64
import hashlib
import importlib.util
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
REPO = ROOT.parent
BUILD = ROOT / "build"
BUILD.mkdir(exist_ok=True)

spec = importlib.util.spec_from_file_location("web_DOSSEL", ROOT / "web/web.py")
plugin = importlib.util.module_from_spec(spec)
spec.loader.exec_module(plugin)

renderer, startup = plugin.build_renderer(ROOT, BUILD)
synth_c = plugin.prepare_music(ROOT / "src", BUILD)
wasm_path = BUILD / "DOSSEL.wasm"
subprocess.run(
    [
        "clang",
        "--target=wasm32",
        "-O3",
        "-nostdlib",
        "-ffp-contract=off",
        *plugin.WASM_FLAGS,
        "-Wl,--no-entry,--allow-undefined,--export=render,--strip-all",
        synth_c,
        "-o",
        wasm_path,
    ],
    check=True,
)
music_b64 = base64.b64encode(wasm_path.read_bytes()).decode()

template = (REPO / "site/gallery/player.html").read_text()
html = (
    template.replace("DEFER_CONTEXT", "false")
    .replace("RENDERER", renderer)
    .replace("STARTUP", startup)
    .replace("ASPECT", str(1280 / 720))
    .replace("SAMPLING", "auto")
    .replace("PRESSED", "true")
    .replace("EFFECT", "Bloom on")
    .replace("SCALE", "1")
    .replace("SHADERS", "[]")
    .replace("AUDIO64", music_b64)
    .replace("CONFIG", json.dumps([1280, 720, 68, 2640]))
    .replace("TITLE", "Dossel")
)
packed = plugin.pack_player(html)
out_html = BUILD / "DOSSEL.html"
out_html.write_text(packed)
size = len(packed.encode())
assert size <= 56320, f"DOSSEL.html is {size} bytes, over the 55 KiB target!"
assert size <= 65536, f"DOSSEL.html exceeds 65,536 bytes ({size})"
print(f"[PASS] DOSSEL.html = {size} bytes (WASM = {wasm_path.stat().st_size} bytes, {65536 - size} below limit)")

# Verify bit-for-bit SHA-256 identity between native ./build/dossel audio and WASM render()
native_bin = BUILD / "dossel"
if native_bin.is_file():
    native_pcm = subprocess.check_output([str(native_bin), "audio"])
    native_sha = hashlib.sha256(native_pcm).hexdigest()
    wasm_sha = subprocess.check_output(
        [
            "node",
            "-e",
            f"""
const fs = require("fs"), crypto = require("crypto");
const m = new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync({json.dumps(str(wasm_path))})), {{}}).exports;
const pcm = Buffer.from(m.memory.buffer, m.render(), 48000 * 68 * 8);
process.stdout.write(crypto.createHash("sha256").update(pcm).digest("hex"));
""",
        ],
        text=True,
    )
    assert native_sha == wasm_sha, f"Audio SHA-256 mismatch: native={native_sha} vs wasm={wasm_sha}"
    print(f"[PASS] Native & WASM audio bit-identical (SHA-256: {native_sha})")
