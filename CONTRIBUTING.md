# Contributing & Submitting a 64 KiB Demo

We welcome original **64 KiB procedural audiovisual demos** from the community!  
Every submission is reviewed via a **GitHub Pull Request** and automatically verified by our CI judge (`site/judge.py` + GitHub Actions) before maintainer review and publication on [64kb.msaraiva.org](https://64kb.msaraiva.org/).

---

## Tracks (Technical Rules)

Pick the track that fits your demo and declare it in `site/catalog.json` (`"track"`):

| Track | Native Binary Requirement | Web Player Requirement | Allowed Dependencies |
|---|---|---|---|
| **`pure-asm`** | Linux x86-64 ELF `<= 65,536` bytes, **100% Assembly** in `<Demo>/src/` (zero `.c`/`.h`), linked directly with `ld` | Standalone `site/dist/<Demo>.html` `<= 65,536` bytes | `libSDL2`, `libEGL`, `libGL`, `libc` (zero `libm.so.6`) |
| **`native-64k`** | Linux x86-64 ELF `<= 65,536` bytes (any compiled language) | Standalone `site/dist/<Demo>.html` `<= 65,536` bytes | Standard system graphics/audio libs |
| **`web-64k`** | Optional (not required) | Standalone `site/dist/<Demo>.html` `<= 65,536` bytes | WebGL 2 + WebAssembly (zero external network requests) |

---

## Hard Rules (Enforced by CI Judge)

1. **Strict 64 KiB budget:**
   - Every submitted player binary and/or standalone web HTML file MUST be **`<= 65,536` bytes** uncompressed.
2. **Zero external assets:**
   - No pre-recorded audio, images, textures, fonts, or 3D meshes. Every pixel and every audio sample must be synthesized procedurally from code.
   - Zero external HTTP requests at runtime (must play 100% offline).
3. **Deterministic & verifiable:**
   - Native demos must pass `make -C <Demo> check` (size check, deterministic headless frame render, audio synthesis check).
   - Web players must build via `cd site && python3 build.py` and pass `site/judge.py`.
4. **Clean PR scope:**
   - A demo submission PR should only add `<Demo>/` and append your entry to `site/catalog.json`.
   - Do **not** modify other demos or repository infrastructure (`.github/`, the root `Makefile`, `site/build.py`, `site/judge.py`, `site/test.cjs`, `site/gallery/`, `site/engines/`, `site/kit/`, `site/worker/`).
5. **Originality, License & Safety:**
   - Your submission must be your original work (or properly attributed) and compatible with the repository's **MIT license**.
   - If your demo contains rapid strobing or lightning flashes, include `"warning": "Lightning flashes"` (or similar) in `site/catalog.json`.

---

## Categories

Choose one `category` in `site/catalog.json`:

- `cinematic` — **3D & Volumetric** (raymarching, atmospheric, architectural, organic 3D scenes)
- `retro-hw` — **Retro Hardware** (faithful tributes to classic CPUs, consoles, and home computers)
- `pixel-worlds` — **Pixel & Chiptune** (low-res pixel scenes, chiptune & FM narratives)
- `graphic-art` — **Print & Vector** (typography, woodcut/origami, oscilloscope vectors, graphic design)

---

## Required Directory Layout

```text
<DemoName>/
├── Makefile            # Required for pure-asm / native-64k (targets: all, check, package)
├── README.md           # Concept, build instructions, technical highlights
├── src/                # Native source code (pure NASM .asm/.inc for pure-asm track)
├── shaders/            # Optional GLSL shaders (if separate from src/)
├── web/
│   ├── web.py          # Plugin hooks for site/build.py (build_renderer / build_renderer_webgpu / prepare_music / adapt_shader)
│   ├── render.js       # WebGL 2 renderer (if custom pipeline)
│   └── synth.c         # Audio synth compiled to WASM by site/build.py
└── docs/
    ├── <hero>.jpg      # 16:9 hero still (or .png for non-film pixel demos)
    └── <thumb>.jpg     # Thumbnail still (or .png for non-film pixel demos)
```

---

## Adding Your Entry to `site/catalog.json`

Append a JSON object to `site/catalog.json`:

```json
{
  "dir": "MyDemo",
  "title": "My Demo",
  "id": "31",
  "hero": "hero",
  "thumb": "thumb",
  "seconds": 64,
  "grid": [1280, 720],
  "cover": 600,
  "genre": "Volumetric study",
  "description": "One or two evocative sentences describing what unfolds on screen.",
  "film": true,
  "category": "cinematic",
  "track": "pure-asm",
  "tags": ["raymarching", "synth", "3d"],
  "author": "Your Name",
  "year": 2026,
  "nativeBytes": 54321,
  "youtube": "https://youtu.be/YOUR_4K_VIDEO_ID"
}
```
*(The `"youtube"` field is optional — when set, the gallery automatically displays a **Watch in 4K** button on both the hero banner and the demo card.)*

A demo may add a WebGPU edition with `"webgpu": true`. See the [kit guide](site/kit/README.md#two-editions). `<Demo>.html` must still play on WebGL 2, and each file must stay within 65,536 bytes.

---

## Local Verification Before Opening a PR

Run these commands locally so your PR passes the automated judge on the first try:

```bash
# 1. Build and verify your native binary (pure-asm / native-64k tracks)
make -C MyDemo check

# 2. Build the web gallery & standalone HTML player
cd site && python3 build.py

# 3. Run the automated submission judge locally
python3 site/judge.py --demo MyDemo

# 4. Optional: play the demo offline in Chromium, as CI does (needs playwright-core)
CHROME=/path/to/chromium NODE_PATH=/path/to/node_modules \
  python3 site/judge.py --demo MyDemo --verify-web
```

The judge also checks these rules:

- **Player:** it reads the binary's path from the `all:` target of your `Makefile`.
- **Libraries:** `pure-asm` links only SDL2, EGL, GL and libc. An exception needs a maintainer to add your demo to `EXTRA_LIBS` in `site/judge.py`.
- **Self-contained HTML:** no absolute URLs, loaded files or network APIs such as `fetch()`, including inside compressed parts. Links in whole-line `//` comments are allowed.
- **Kit:** `tools/kit/` must match its `SHA256SUMS`. Update it with `python3 site/kit/sync.py MyDemo`.

Once all checks pass, open a Pull Request using the **Demo Submission** template. GitHub Actions will automatically run the judge and post a live scorecard comment on your PR!
