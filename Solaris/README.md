# SOLARIS

A pure x86-64 assembly (`nasm -felf64` + `ld`) 64 KiB Linux architectural light-timelapse demo inspired by Tadao Ando, James Turrell, and monumental brutalism — zero C runtime or `libm` dependency.

## Overview
- **Duration**: 72 seconds (`4,320` frames @ `60 fps`), `48 kHz` stereo synthesized audio via x87 FPU (`fsin`/`fcos`/`f2xm1`/`fscale`) + SSE2 DSP.
- **Acts**:
  1. **First Light (`0–18 s`)**: Approach across wind-rippled desert sand dunes toward a battered board-formed concrete monolith as pre-dawn indigo yields to low amber sunrise.
  2. **The Living Sundial (`18–36 s`)**: Inside the cavernous concrete sanctum, volumetric light shafts slice through East clerestory bays and the stepped circular roof oculus, sweeping across concrete panels, tie-holes, water mirror trough, and floating dust motes.
  3. **Solar Zenith & Golden Hour (`36–56 s`)**: Zenith beam pours directly down onto the tilted brass-inlaid gnomon altar before descending into low-angle copper-gold sunset beams across shadowed ribs.
  4. **Nocturne Oculus & Title (`56–72 s`)**: Deep cobalt desert night frames a rotating starfield inside the roof oculus and its water reflection beneath an architectural `SOLARIS` title plate, fading cleanly to pure black on frame `4319`.

## Build & Run
```bash
make all       # Assemble with NASM & link with ld -> build/solaris (<= 65,536 bytes)
make run       # Live 1280x720 SDL2 + OpenGL 4.5 playback with 48 kHz audio
make check     # Verify <= 64 KiB size, readelf -d deps, black frames 0 & 4319, CLI validation, audio!=music
make test      # Verify deterministic frame output and 4K headless render
make stills    # Render Act I–IV 1280x720 JPEGs into docs/
make movie     # Encode 1280x720 MP4 with audio to build/solaris.mp4
make uhd       # Encode 3840x2160 4K MP4 with audio to build/solaris_4k.mp4
make package   # Create dist/solaris-linux-x86_64.zip
```

## CLI Usage
- `./build/solaris` — live `1280x720` playback (`SPACE` pause/resume, `ESC`/`Q` quit)
- `./build/solaris <0..4319>` — headless EGL `1280x720` raw RGBA8 (top-to-bottom) to `stdout`
- `./build/solaris <0..4319> 4k` — headless EGL `3840x2160` raw RGBA8 to `stdout`
- `./build/solaris video [4k]` — stream all `4,320` raw RGBA8 frames to `stdout`
- `./build/solaris audio` — stream `72 s` `48 kHz` stereo float32 PCM (`music` + desert wind)
- `./build/solaris music` — stream `72 s` `48 kHz` stereo float32 PCM (score only)

## Runtime Dependencies
- Linux x86-64 with OpenGL 4.5 / EGL (`libSDL2-2.0.so.0`, `libEGL.so.1`, `libGL.so.1`, `libc.so.6`)
