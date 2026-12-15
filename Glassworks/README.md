# GLASSWORKS

A 64 KiB Linux x86-64 pure NASM assembly + GLSL 450 procedural optical demo (**Spectral Refraction & Real Caustics**).

## Overview
An intimate 72-second (4,320 frames @ 60 fps) study of a Venetian glassblowing workshop synthesized entirely at runtime with zero external assets, assembled in pure x86-64 NASM (`src/main.asm`, `src/gpu.asm`, `src/score.asm`) and linked directly with `ld` against `libSDL2-2.0.so.0`, `libEGL.so.1`, `libGL.so.1`, and `libc.so.6` (no C compiler, no `libm`):

1. **Act I — The Glory Hole Furnace (`0–18s`)**: 1100°C molten gather emerging from a fiery brick furnace mouth with Planckian blackbody glow, heat shimmer, and rising embers.
2. **Act II — Breath & Spin (`18–36s`)**: Spinning molten gob inflating an internal air cavity and forming 16 optical flutes while cooling from cherry-orange through honey-amber to clear crystal.
3. **Act III — Spectral Caustics (`36–56s`)**: Cool skylight shaft refracting through the fluted crystal vessel across charred oak planks and steel jacks, computed via a real 6-wavelength GPU photon grid + additive Jacobian mesh splat (`256×256×6` rays) and 4× RGSS 12-band optical raytracing with Cauchy dispersion and Total Internal Reflection.
4. **Act IV — Still Life & Title (`56–72s`)**: Shallow-DOF macro still life with furnace-ember bokeh and procedural SDF typography.

## Build & Usage

```bash
make            # assemble with NASM + link with ld (<= 64 KiB stripped ELF)
make run        # live 1280x720 SDL2+OpenGL playback with 48 kHz stereo audio
make check      # verify binary size, CLI contract, determinism, and audio invariants
make test       # full check including 4K render and live smoke check
make stills     # render 4 act stills into docs/
make movie      # encode 1280x720 MP4 to dist/glassworks-720p.mp4
make uhd        # encode 3840x2160 4K MP4 to dist/glassworks-4k.mp4
make package    # build dist/glassworks-linux-x86_64.zip
```

### Direct CLI
- `./build/glassworks` — Live 1280×720 playback with stereo audio
- `./build/glassworks <frame>` — Render frame `0..4319` at 1280×720 RGBA8 to stdout
- `./build/glassworks <frame> 4k` — Render frame `0..4319` at 3840×2160 RGBA8 to stdout
- `./build/glassworks video [4k]` — Stream all 4,320 frames RGBA8 to stdout
- `./build/glassworks audio` — Write 72s 48 kHz stereo float32 PCM (score + workshop ambience) to stdout
- `./build/glassworks music` — Write 72s 48 kHz stereo float32 PCM (score only) to stdout
