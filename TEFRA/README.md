# 38 · TEFRA

*A fissure opens in the tundra. The light comes from below.*

A 64 KiB Linux x86-64 and WebGL 2 procedural cinematic demo depicting a basaltic fissure eruption between nautical night and blue hour. One physical temperature field drives the black-body radiance of the lava, lights the snow, craggy basalt, meltwater steam and volcanic ash ceiling from below, and conducts the procedural E Phrygian orchestral score and volcanic foley.

The native Linux executable compiles in **33,488 bytes** of pure x86-64 NASM assembly (`libSDL2`, `libEGL`, `libGL`, `libc`; zero C/C++ in `src/`, zero `libm.so.6`). Every frame is seek-independent and deterministic.

## Browser edition

Run `python3 site/build.py` from the repository root and open `site/dist/TEFRA.html` directly (including from `file://`, completely offline).

| File | Renderer | Build size |
| --- | --- | ---: |
| `build/tefra` | OpenGL 4.5 + SDL2 / EGL | 33,488 bytes |
| `site/dist/TEFRA.html` | WebGL 2 + WebAssembly | 34,240 bytes |

- Append `?eco` to `TEFRA.html` for lower-resolution 3D noise, lava field, spatter count, and quarter-resolution volumetric plume.
- Native and WebAssembly soundtracks share the exact same scalar IEEE-754 `float32` polynomials and integer PCG hash, producing bit-for-bit identical 48 kHz stereo PCM (`SHA-256: bc858450cc787689e62c7705cf45fb139b29c7e609d54e3349844158fbff348a`).

## Overview (68s · 4,080 frames @ 60 fps · 9 shots)
- **Act I (`0–12s`, Shots 1–2) — Cold Ground**: Midnight-blue snowbound tundra under an overcast arctic cloud ceiling that begins glowing volcano-orange from below before the source appears; steam lifts at 3 s, a hairline fissure ignites at 4 s, and a macro lens watches snow slump into churning 1,250 K magma.
- **Act II (`12–32s`, Shots 3–5) — Curtain of Fire**: The plain unzips outward in both directions; seven lava fountains climb up to 60 m, launching closed-form ballistic spatter clots with aerodynamic drag and Stefan-Boltzmann radiative cooling ($dT/dt = -k T^4$), followed by a low flight over two-phase advected Voronoi pahoehoe crust plates.
- **Act III (`32–52s`, Shots 6–7) — Under Its Own Light**: A buoyant ash column closes into a billowing ceiling lit from underneath by a 16-height fluence pyramid and analytical line-light fountains, while lava carves a sunken melted trench beside a reflective meltwater pond and white snow-melt steam.
- **Act IV (`52–68s`, Shots 8–9) — Basalt**: Fountains collapse as blue hour brightens in the east; 85 m west on untouched snow, five 14 m lava channels spell **`TEFRA`**, burning molten orange-gold at 58 s and cooling from the edges inward into raised, fractured black basalt.

## CLI Contract
```text
./build/tefra                 Live 1280x720 SDL2 + OpenGL 4.5 playback with 48 kHz stereo audio (Esc/Q to quit)
./build/tefra <frame>         Render frame 0..4079 headless via EGL (1280x720 RGBA8 top-to-bottom on stdout)
./build/tefra <frame> 4k      Render frame 0..4079 headless via EGL (3840x2160 RGBA8 top-to-bottom on stdout)
./build/tefra video [4k]      Stream all 4,080 frames raw RGBA8 to stdout
./build/tefra audio           Write 68s x 48,000 Hz x 2 ch float32 PCM (score + volcanic foley) to stdout
./build/tefra music           Write 68s x 48,000 Hz x 2 ch float32 PCM (E Phrygian orchestral score) to stdout
```

## Build & Verification
```sh
make            # Build stripped pure-ASM executable (<= 65,536 bytes)
make run        # Live playback
make check      # Verify size, dynamic libs, CLI args, black end-frames, determinism, audio & 1-frame event sync
make test       # Full check + sequential seek equivalence
make bench      # Benchmark 720p and 4K frame times through native read-back
make stills     # Render docs/{glow,rupture,crust,ceiling,title,ceiling_4k}.jpg
make movie      # Encode dist/tefra-720p.mp4 (68s 720p60 H.264 + AAC stereo)
make uhd        # Encode dist/tefra-4k.mp4 (68s 4K60 H.264 + AAC stereo)
make package    # Bundle dist/tefra-linux-x86_64.zip
```

## Architecture
- **Host (`src/main.asm`)**: Pure x86-64 NASM entry point (`_start`), CLI parser, headless EGL surfaceless/pbuffer driver, Linux `sys_write` stdout streaming, and SDL2 live playback.
- **GPU Renderer (`src/gpu.asm`)**: Table-driven OpenGL 4.5 core loader and 7-pass frame pipeline (`noise` 3D startup bake, `field` 512² state + pre-exposed Planck radiance + mipmap pyramid, `glow` 16-height upward fluence atlas, `scene` terrain/boulders/fountains + 3-ray silhouette AA, `spatter` closed-form ballistic quads, `plume` half-res volumetric steam + ash, `composite` depth-aware tent upsample + heat shimmer + pond reflections, `finish` 12-tap golden-spiral bloom + AgX + dither). Shaders are packed with [`tools/kit/`](../site/kit/README.md) and decoded at startup by `cm.asm`.
- **Sound (`src/score.asm` & `web/synth.c`)**: Bit-identical pure-float32 synthesizer locked to `src/events.inc` at 240 Hz control rate — E Phrygian cellos and low brass, 5-mode inharmonic timpani with a 40–44 s crescendo roll, infrasonic ground rumble, height-modulated fountain roar, pressurized steam hiss, glassy basalt crack resonators, clot landing thuds, tundra wind, and a 4-line Householder FDN stereo reverb.
