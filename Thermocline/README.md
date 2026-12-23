# THERMOCLINE Remastered

[Watch in 4K60](https://youtu.be/OwdHVULWvAo)

A 64 KiB Linux x86-64 procedural cinematic demo depicting an aerial ascent from a storm-tossed ocean through a towering volumetric supercell into the quiet stratosphere.

The remaster runs in **27,728 bytes** on Linux. A 256 × 256 inverse FFT
reconstructs a wind-driven sea from a wave spectrum. Eight earlier samples
of the wave field leave foam behind the breaking crests even when seeking
directly to a frame. Cloud cover attenuates the sun and its shafts during
the climb. Branching flashes and rolling thunder mark the passage through
the storm.

## Browser edition

[Play in the browser](https://64kb.msaraiva.org/Thermocline.html) or run
`python3 site/build.py` from the repository root and open
`site/dist/Thermocline.html`. Each edition is one offline file with its own
renderer and the WebAssembly synthesizer. The gallery opens the WebGPU
edition when the browser has a hardware adapter.

| File | Renderer | Reference build |
| --- | --- | ---: |
| `Thermocline.html` | WebGL 2 | 32,614 bytes |
| `Thermocline.webgpu.html` | WebGPU | 41,858 bytes |

- WebGPU runs the sea transform in compute passes. WebGL 2 uses fragment
  passes and a texture atlas, with simpler waves on limited hardware.
- Append `?eco` to either file for lower-resolution clouds.
- The gallery build uses the checked-in WGSL. After editing the native
  cloud, noise, scene or post shaders, run
  `python3 Thermocline/tools/wgsl/generate.py` from the repository root
  with Cargo installed. The sea compute kernel lives in `web/sea.wgsl`
  and is maintained separately.

## Overview (72s · 4,320 frames @ 60 fps)
- **Act I (`0–18s`) — Dark Ocean & Gathering Wall**: Fast low-altitude flight over choppy multi-scale storm waves toward a brooding slate-blue supercell wall cloud backlit by a low golden-coral sunset, with slanted rain curtains sweeping across the horizon.
- **Act II (`18–36s`) — Into the Updraft**: Banking climb along swirling volumetric cumulus towers sculpted with 3D Perlin-Worley / Worley FBM noise, dual-lobe Henyey-Greenstein forward scattering, and multi-octave Beer-Powder silver linings.
- **Act III (`36–54s`) — The Electric Heart**: Entering the storm's dark anvil cathedral where analytical multi-forked lightning arcs illuminate translucent cloud vaults from within in electric violet-cyan bursts.
- **Act IV (`54–72s`) — Stratospheric Calm & Title**: Breaking through the overshooting anvil dome above an endless sunlit/moonlit sea of cloud tops beneath Earth's curved Rayleigh/Ozone blue limb and a 2D-cubemap starry sky, framed by procedural SDF `"THERMOCLINE"` typography.

## CLI Contract
```text
./build/thermocline                 Live 1280x720 SDL2 + OpenGL 4.5 playback with 48 kHz stereo audio (Esc/Q to quit)
./build/thermocline <frame>         Render frame 0..4319 headless via EGL (1280x720 RGBA8 top-to-bottom on stdout)
./build/thermocline <frame> 4k      Render frame 0..4319 headless via EGL (3840x2160 RGBA8 top-to-bottom on stdout)
./build/thermocline video [4k]      Stream all 4,320 frames raw RGBA8 to stdout
./build/thermocline audio           Write 72s x 48,000 Hz x 2 ch float32 PCM (score + ocean/wind/thunder SFX) to stdout
./build/thermocline music           Write 72s x 48,000 Hz x 2 ch float32 PCM (pure orchestral/synth score) to stdout
```

## Build & Verification
```sh
make            # Build stripped executable (<= 65,536 bytes)
make run        # Live playback
make check      # Verify size <= 64 KiB, CLI validation, pure black frame 0/4319, determinism, audio != music
make test       # Full check + 4K frame verification
make stills     # Render docs/{ocean,updraft,lightning,stratosphere}.jpg
make movie      # Encode dist/thermocline-720p.mp4
make uhd        # Encode dist/thermocline-4k.mp4
make package    # Bundle dist/thermocline-linux-x86_64.zip
```

## Architecture
- **Host (`src/main.asm`)**: Pure x86-64 NASM entry point (`_start`), CLI argument parser, headless EGL surfaceless/pbuffer offscreen driver, Linux `sys_write` stdout streaming, and SDL2 + OpenGL 4.5 real-time audio/video loop — linked directly with `ld` against `libSDL2-2.0.so.0`, `libEGL.so.1`, `libGL.so.1`, and `libc.so.6` (zero C, zero `gcc`, zero `libm.so.6`).
- **GPU Pipeline (`src/gpu.asm`)**: Pure x86-64 assembly dynamic OpenGL 4.5 core extension loader (`eglGetProcAddress` / `SDL_GL_GetProcAddress`), compute/render shader compiler, floating-point FBO + mipmapped progressive bloom pipeline, and 3D volume texture generator.
- **Shaders (`shaders/`)**: Startup GLSL compute shader (`noise3d.comp`) generating tileable `128^3` Perlin-Worley and `64^3` detail Worley 3D textures; half-resolution volumetric cloud + rain raymarcher (`clouds.frag`) outputting RGBA16F HDR light, transmittance, and premultiplied depth; full-resolution atmospheric sky, ocean, stars, capsule-culled lightning bolts, and cloud composite (`thermocline.frag`); ACES + progressive bloom + SDF title post-pass (`post.frag`). Minified and compressed by [`tools/kit/`](../site/kit/README.md). A 900-byte context-mixing decoder in NASM unpacks them at startup.
- **Audio (`src/score.asm`)**: Pure x86-64 NASM procedural 48 kHz stereo synthesizer using x87 (`fsin`, `fldl2e`/`f2xm1`/`fscale`) and SSE2 math — detuned analog-warm orchestral chords (`Dm9 -> Bbmaj7 -> Gm9 -> A7sus4 -> Dmaj9`), FM starlight chimes, stereo FDN reverb, surf/wind/thunder SFX locked to lightning timestamps, DC blocker, and soft limiter.
