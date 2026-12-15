# Infinite Press

A 64 KiB Linux x86-64 procedural graphic-design intro celebrating the **Swiss International Typographic Style** (Josef Müller-Brockmann, Armin Hofmann) and **Saul Bass** mid-century kinetic film titles, written in **100% pure NASM x86-64 assembly + GLSL 450 core** (linked directly via `ld` with zero C runtime objects and zero `libm`).

- **Duration**: 64 seconds (3,840 frames @ 60 fps, 120 BPM)
- **Visuals**: Custom GLSL 450 core analytic SDF vector & Swiss Grotesque typography engine, archival cotton rag substrate, and subtractive spot-ink overprint blending (`Vermilion Red`, `Cobalt Blue`, `Ochre Yellow`, `Carbon Black`).
- **Audio**: Pure x87 + SSE2 synthesized 48 kHz stereo acoustic jazz trio (swinging ride cymbal & hi-hat chiks, snare rimshots & cascading tom fills, walking upright double bass, dry Bebop piano voicings) layered with tactile letterpress foley (`audio` vs `music`).

## Architecture
- `src/main.asm` — ELF `_start` (`__libc_start_main`), CLI routing, syscall `write_all` I/O
- `src/gpu.asm` — EGL headless offscreen FBO renderer, GL 4.5 loader, SDL2 live playback window
- `src/score.asm` — Hardware x87 `fsin`/`f2xm1`/`fscale` + SSE2 soft-limiting jazz trio & foley synth
- `src/shader.vert`, `src/shader.frag` — GLSL 450 core analytic SDF Swiss typography & overprint engine

## Acts
1. **Act I — The Swiss Grid (0–16s)**: 12-column modular grid hairlines snap in as primary color blocks slide and overprint to assemble `INFINITE PRESS`.
2. **Act II — Musica Viva (16–32s)**: Concentric curved arcs and diagonal stepped rectangles pulse and rotate in sync with the jazz rhythm.
3. **Act III — Saul Bass Kinetic Cutouts (32–48s)**: Jagged paper cutouts, rhythmic staircases, tumbling geometric letterforms (`6 4 K B 1 9 5 8`), and split-screen polarity inversions on drum fills.
4. **Act IV — Colophon & Overprint Finale (48–64s)**: All motifs converge into a balanced Swiss exhibition poster (`INFINITE PRESS · 64KB · ZURICH / 1958`) with registration crop marks and spot-ink swatches.

## Build & CLI
```sh
make            # builds stripped build/infinitepress via nasm + ld (<= 65536 bytes)
make check      # verifies size, ELF flags, CLI, frames, and audio stats
make test       # runs check + exports docs/*.jpg stills
make movie      # renders dist/infinitepress-720p.mp4
make uhd        # renders dist/infinitepress-4k.mp4
make package    # creates dist/infinitepress-linux-x86_64.zip
```

### Usage
- `./build/infinitepress` — live 1280×720 SDL2 + OpenGL playback with audio (`Esc`/`Q` to quit)
- `./build/infinitepress <frame>` — headless EGL offscreen render (`0..3839`, 1280×720 raw RGBA8 to stdout)
- `./build/infinitepress <frame> 4k` — headless 3840×2160 raw RGBA8 to stdout
- `./build/infinitepress video [4k]` — stream all 3,840 frames raw RGBA8 to stdout
- `./build/infinitepress audio` — 64s 48 kHz stereo float32 PCM with letterpress SFX to stdout
- `./build/infinitepress music` — 64s 48 kHz stereo float32 PCM (pure jazz trio) to stdout
