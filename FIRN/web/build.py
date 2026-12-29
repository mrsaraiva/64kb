"""Build just the standalone FIRN player using the gallery's read-only template."""
import base64
import json
from pathlib import Path
import subprocess
import web

root = Path(__file__).resolve().parents[1]
out = root / "build"
out.mkdir(exist_ok=True)
wasm = out / "FIRN.wasm"
source = web.prepare_music(root / "src", out)
subprocess.run([
    "clang", "--target=wasm32", "-O3", "-nostdlib", "-ffp-contract=off",
    *web.WASM_FLAGS, "-Wl,--no-entry,--allow-undefined,--export=render,--strip-all",
    source, "-o", wasm,
], check=True)
renderer, startup = web.build_renderer(root, out)
page = (root.parent / "site/gallery/player.html").read_text()
for key, value in {
    "DEFER_CONTEXT": "false", "RENDERER": renderer, "STARTUP": startup,
    "ASPECT": str(1280 / 720), "SAMPLING": "auto", "PRESSED": "true",
    "EFFECT": "Bloom on", "SCALE": "1", "SHADERS": "[]",
    "AUDIO64": base64.b64encode(wasm.read_bytes()).decode(),
    "CONFIG": json.dumps([1280, 720, 70, 3600]), "TITLE": "Firn",
}.items():
    page = page.replace(key, value)
data = web.pack_player(page).encode()
if len(data) > 65536:
    raise ValueError(f"Player exceeds 64 KiB at {len(data)} bytes")
(out / "FIRN.html").write_bytes(data)
print("FIRN.html", len(data))
