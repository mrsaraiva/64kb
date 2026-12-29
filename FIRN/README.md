# 39 · FIRN

*Descend a glacier moulin to thousand-year blue light and emerge beneath the aurora.*

A 64 KiB Linux x86-64 and WebGL 2 procedural cinematic demo traversing a single continuous 3D Arctic glacier from low-sun wind-carved sastrugi down a 20-metre helical meltwater moulin, through a scalloped englacial ice cathedral, and out through a calving portal arch into polar night under a geomagnetic Aurora Borealis.

The native Linux executable compiles in **36,304 bytes** of pure x86-64 NASM assembly (`libSDL2`, `libEGL`, `libGL`, `libc`; zero C/C++ in `src/`, zero `libm.so.6`). Every frame is seek-independent and deterministic.

## Browser edition

Run `make web` in FIRN to build a single offline `build/FIRN.html` file (**44,019 bytes** packed with `gzip_page()`, opening directly from `file://` with zero external requests).

| File | Renderer | Build size |
| --- | --- | ---: |
| `build/firn` | OpenGL 4.5 + SDL2 / EGL | 36,304 bytes |
| `build/FIRN.html` | WebGL 2 + WebAssembly | 44,019 bytes |

- Append `?eco` to `FIRN.html` for lower-resolution 3D Worley/FBM noise (`64³`), sky/aurora dome (`512×256`), caustic field (`256²`), particle count (`8,000`), and quarter-resolution volumetric shafts.
- Native SSE2 (`src/score.asm`) and WebAssembly (`web/synth.c`) synthesizers execute identical scalar IEEE-754 `float32` operations and integer PCG hashes, producing bit-for-bit identical 48 kHz stereo PCM (`SHA-256: b99d92dd1107bd17552c6d14e79627ea593968bdf0235c76c7ba930e595a9973`).

The Web build reads the shared player template from `../site/gallery/player.html`. All build products stay under `build/`.

## Four acts in 70 seconds

The camera uses integrated velocity ramps and quintic blends for position, heading, pitch, roll and field of view. Exposure follows the same clock. The renderer bakes the static firn height, channel level and rocky bed into a 2048² world-space texture at startup (1024² in eco mode). Near its boundaries the analytic height fields take over continuously. Geometry, refracted rays, particles and mist share those coordinates.

- **Surface, 0–16 s.** A warped, anisotropic ridge field shapes the firn. Central differences resolve wind lips, with fine octaves fading as the pixel footprint grows. The meltwater shader traces reflected and refracted rays against the undercut bank and the channel bed. Wave curvature concentrates light on submerged ice and breaks up foam along the shelves.
- **Moulin, 16–34 s.** The camera follows helical flutes past folded dust and tephra layers, air lenses and a turbulent plunge pool. Wet ice uses separate Schlick and GGX/Smith lobes for the substrate and surface film.
- **Cave, 34–52 s.** Squared cellular distances carve scallops. Refracted segments intersect seven families of fracture sheets. Three depths resolve flattened air bubbles in folded strata. The wave Hessian includes the mixed derivative. Its determinant estimates focusing on the vault. One world-space reflection ray sees the same ice, bed, mountain and sky functions as the camera, including off-screen geometry. Snell refraction resolves the submerged bed, with exponential path attenuation and depth-dependent wave focusing.
- **Aurora, 52–70 s.** Three folded sheets follow a tilted magnetic field. Their range and Earth curvature determine emission altitude. Smooth profiles approximate oxygen green (557.7 nm), oxygen red (630.0 nm) and ionized nitrogen violet (427.8 nm). Clipped planes shape the bergs, with narrow thermal notches at the waterline. The title reflection follows the lagoon slope.

The ice model uses six effective absorption bands paired into display RGB. It integrates Beer–Lambert extinction and single scattering over six intervals with a Henyey–Greenstein phase function (g = 0.81). Thin features use a second interface and one internal reflection when refraction fails. Incident lighting, the spectral coefficients and auroral colours are artistic approximations. The final pass uses an AgX curve, timed exposure and a low-weight bloom.

## CLI Contract
```text
./build/firn                  Live 1280x720 SDL2 + OpenGL 4.5 playback with 48 kHz stereo audio (Esc/Q to quit)
./build/firn <frame>          Render frame 0..4199 headless via EGL (1280x720 RGBA8 top-to-bottom on stdout)
./build/firn <frame> 4k       Render frame 0..4199 headless via EGL (3840x2160 RGBA8 top-to-bottom on stdout)
./build/firn video [4k]       Stream all 4,200 frames raw RGBA8 to stdout
./build/firn audio            Write 70s x 48,000 Hz x 2 ch float32 PCM (score + glacial foley) to stdout
./build/firn music            Write 70s x 48,000 Hz x 2 ch float32 PCM (5/4 glacial score only) to stdout
```

## Build & Verification
```sh
make            # Build stripped pure-ASM executable (<= 65,536 bytes)
make web        # Build the standalone WebGL 2 + WASM player
make run        # Live playback
make check      # Verify size, dynamic libs, CLI args, black end-frames, determinism, audio & 1-frame event sync
make test       # Full check + sequential seek equivalence
make bench      # Benchmark 720p and 4K frame times through native read-back
make stills     # Render docs/{surface,moulin,cave,aurora,aurora_4k}.jpg
make movie      # Encode dist/firn-720p.mp4 (70s 720p60 H.264 + AAC stereo)
python3 tools/motion.py dist/firn-720p.mp4 build/motion/after  # 4,199 luma comparisons and 16-frame strips
make uhd        # Encode dist/firn-4k.mp4 (70s 4K60 H.264 + AAC stereo)
make package    # Bundle dist/firn-linux-x86_64.zip
```

The motion scan requires FFmpeg, NumPy and Pillow. It compares consecutive decoded 8-bit luma planes, both full frame and in 32 × 30 pixel tiles. The strips show each frame over its absolute difference from the previous frame at 6× gain. A spike exceeds 2.5 times the centered 17-pair median by ratio and clears an absolute margin of 2 luma levels globally or 24 for the hottest tile. This detects sudden changes. Continuous camera movement, fine shimmer and gradual appearance changes still require visual inspection.

## Architecture
- **Host (`src/main.asm`)**: Pure x86-64 NASM entry point (`_start`), CLI parser, headless EGL surfaceless/pbuffer driver, Linux `sys_write` stdout streaming, and SDL2 live playback.
- **GPU Renderer (`src/gpu.asm`)**: Table-driven OpenGL 4.5 core loader and 7-pass frame pipeline (`noise` $128^3$ 3D Worley/FBM startup bake, `terrain` static height fields, `sky` $1024\times 512$ equirectangular HDR sky & geomagnetic aurora dome, `caustics` $512^2$ Hessian wave-focusing network, `scene` unified glacier SDF + 6-step refracted subsurface Beer-Lambert/HG bubble march + world-space Fresnel bounce, `drops` stateless motion-blurred spindrift/spray/Minnaert drops, `mist` half-res crepuscular shafts & spindrift, `composite` depth-aware tent upsample + directional edge antialiasing + `FIRN` SDF typography, `finish` 12-tap golden-spiral bloom + AgX + PCG dither). Shaders are packed with [`tools/kit/`](../site/kit/README.md) and decoded at startup by `cm.asm`.
- **Sound (`src/score.asm` & `web/synth.c`)**: Bit-identical pure-float32 synthesizer locked to `src/events.inc` at 240 Hz control rate — 5/4 D-modal bowed string cluster opening to D Lydian under the aurora, stretched-partial singing glass harmonica, 8-harmonic undulating additive aurora pad, Minnaert air-bubble radial chirp water drops, 3-mode noise-excited inharmonic ice groans, tubular comb-filtered moulin torrent, dual-formant Arctic wind, and a space-adaptive 4-line Householder FDN stereo reverb.
