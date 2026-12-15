# MANGUE

A self-contained **64 KiB** Linux x86-64 executable procedural demo (*Brazilian Mangrove at Dusk*, 72 seconds / 4,320 frames @ 60 fps, 1280×720 & 4K UHD) written in **100% pure x86-64 NASM assembly + `ld`** (zero C/H files in `src/`, zero `libm`, zero external assets).

## Architecture
- **Entry, CLI & EGL/SDL2 Runtime (`src/main.asm`)**: Direct `_start` -> `__libc_start_main` entry, strict CLI argument handling, headless EGL surfaceless/pbuffer offscreen rendering + RGBA8 streaming, and live SDL2+OpenGL 4.5 playback with streaming audio.
- **GPU Pipeline & LZSS Unpacker (`src/gpu.asm`)**: In-memory LZSS decompressor for packed GLSL 4.50 core shaders (`build/shaders.bin` + `build/shaders.inc`), cubic Hermite camera/environment keyframes, and a 5-pass HDR pipeline (raymarched scene, 1/2-res volumetric fog & rays, separable bloom, bokeh DoF & ACES filmic post-process).
- **Audio Synthesizer (`src/score.asm`)**: Zero-`libm` x87/SSE2 audio synthesis engine (`fsin`/`fcos`/`f2xm1`/`fscale`) driving all musical voices and estuarine ambience.
- **Linked Libraries**: Only `libSDL2-2.0.so.0`, `libEGL.so.1`, `libGL.so.1`, and `libc.so.6` (`-lc`).

## Acts (72s)
1. **Act I — Low Tide & Aerial Roots (`0–18s`)**: Golden-hour low sun over glistening wet estuarine mudflats, dendritic tidal drainage rills, bifurcating *Rhizophora* prop roots with intertidal barnacles, and waving fiddler crabs (*chama-maré*).
2. **Act II — Rising Brackish Tide (`18–36s`)**: Amber-rose sunset filtering through mangrove canopy foliage in misty volumetric god-rays as the tide climbs over the mudflats and ripples break mirror reflections.
3. **Act III — The White Heron (`36–56s`)**: Intimate tele-lens study of a sculpted great egret (*garça-branca*) standing knee-deep in dark tea-colored tannin water beneath twilight mist and expanding concentric leg ripples.
4. **Act IV — Blue Hour & Title (`56–72s`)**: Deep indigo-violet dusk down the flooded mangrove channel with a copper horizon reflection, drifting fireflies (*vaga-lumes*), and an understated `"MANGUE"` title plate fading to pure black on frame `4319`.

## Audio
Synthesized 48 kHz stereo float32 Brazilian coastal chamber score (*rabeca* folk fiddle with dual-biquad body resonance, Karplus-Strong nylon *violão*, *alfaia* heartbeat drum, wooden *claves*, bass pedal, and 4-channel Householder FDN reverb) paired in `audio` mode with estuarine water lapping, droplets, dusk crickets (*grilos*), tree frogs (*pererecas*), and canopy breeze (`audio != music`).

## Build & Run
```bash
make            # Build stripped ELF build/mangue (<= 65,536 bytes)
make run        # Live 1280x720 SDL2 + OpenGL 4.5 playback with audio
make check      # Verify <= 64 KiB binary size, non-exec stack & quick checks
make test       # Full verification (CLI validation, black ends, determinism, 4K, audio/music)
make stills     # Render 4 reference 1280x720 stills in docs/
make movie      # Render 1280x720 MP4 to dist/mangue-720p.mp4
make uhd        # Render 3840x2160 4K MP4 to dist/mangue-4k.mp4
make package    # Create dist/mangue-linux-x86_64.zip
```

## CLI Contract
- `./build/mangue` — Live 1280×720 playback with 48 kHz stereo audio.
- `./build/mangue <frame>` (`0..4319`) — Headless EGL offscreen RGBA8 (`1280×720×4`, top-to-bottom) to `stdout`.
- `./build/mangue <frame> 4k` — Headless 3840×2160 RGBA8 to `stdout`.
- `./build/mangue video` / `video 4k` — Stream all 4,320 frames raw RGBA8 to `stdout`.
- `./build/mangue audio` / `music` — Stream 72s × 48,000 Hz × 2 ch stereo float32 PCM to `stdout`.
