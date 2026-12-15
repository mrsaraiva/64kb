# Kintsugi — Ceramic Fracture & Liquid Gold

A 64 KiB Linux x86-64 procedural 3D studio film celebrating the Japanese art of *kintsugi*, written in pure NASM x86-64 assembly (`nasm -felf64` + `ld`) and GLSL 450 core shaders with zero `libm` dependency.

## Architecture

- `src/main.asm` — ELF entry (`_start`), CLI parser, module assembly
- `src/math.asm` — SSE2 vector/quaternion ops and x87 transcendentals (`fsin`, `fcos`, `fptan`, `fpatan`, `f2xm1`, `fyl2x`, `fscale`)
- `src/scene.asm` — 28-shard domain-warped 3D Voronoi ceramic fracture topology, staggered reassembly kinematics, 24 molten gold filaments, and 4-act studio camera choreography
- `src/score.asm` — 48 kHz stereo procedural Karplus-Strong *koto* (*hirajoshi* tuning), bronze *orin* singing bowls, stoneware fracture foley, and FDN hall reverb
- `src/gpu.asm` — Headless EGL offscreen renderer, SDL2 live playback, and 4-pass GLSL 450 HDR raymarching/particles/bloom/post pipeline

## Build & Usage

```sh
make clean all check test package
```

- `./build/kintsugi` — Live 1280x720 SDL2 + OpenGL 4.5 playback with 48 kHz stereo audio
- `./build/kintsugi <frame>` (`0..4319`) — Render single 1280x720 RGBA8 frame to stdout
- `./build/kintsugi <frame> 4k` — Render single 3840x2160 RGBA8 frame to stdout
- `./build/kintsugi video [4k]` — Stream all 4,320 frames RGBA8 to stdout
- `./build/kintsugi audio` — Output 72s 48 kHz stereo float32 PCM (score + foley) to stdout
- `./build/kintsugi music` — Output 72s 48 kHz stereo float32 PCM (pure score) to stdout
