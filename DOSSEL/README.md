# 40 · DOSSEL

*Da serrapilheira à copa emergente da Mata Atlântica, numa manhã depois da chuva.*

A 64 KiB Linux x86-64 (pure NASM) and WebGL 2 + WebAssembly procedural cinematic demo ascending from the damp forest floor of the Brazilian Atlantic Forest through the fluted, bromeliad-draped trunk of a centenary giant tree into its sunlit crown — where an iridescent blue *Morpho* butterfly crosses a golden morning sunbeam — and finally breaking above the emergent canopy to reveal the mist-veiled escarpments of the Serra do Mar and the Atlantic Ocean.

## Highlights

- **Forest floor.** A ray tests both roots of each curled leaf in three jittered layers. The nearest leaf, pebble or soil surface determines the puddle depth, tannin absorption and shoreline. Event-driven capillary waves perturb a procedural canopy reflection blended with screen-space foreground reflections.
- **Understory.** The fig has anisotropic bark relief, fissures and patches of lichen and moss. Four whorls form each tank bromeliad. The view uses a depth-aware HDR aperture gather, selective silhouette supersampling, contact occlusion and an AgX display transform.
- **Canopy.** A 64³ density volume guides lighting and the startup bake of a 128³ branch graph. Each 56 cm cell records its woody connections through six faces. Each shoot carries up to nine wind-driven, cupped quadratic blades. Rays visit every crossed cell in the bounded volume. Blade normals, veins, age and viewing side modulate Beer-Lambert absorption, two scattering lobes and cuticle roughness. Wet surfaces use a GGX rain film with correlated Smith visibility.
- **Morpho.** A finite eight-period interference approximation samples three spectral bands, with a 95 nm chitin layer and 103 nm air gap. Scale tilt, wing camber, venation and an anisotropic reflection lobe shape the flash as the butterfly banks.
- **Coast.** A logarithmic 3072 × 4096 RGBA8 atlas stores terrain height, crown occlusion and species. It is generated once at startup and occupies 48 MiB of GPU memory (12 MiB in Web `?eco`). The final shot traces it under exponential height fog, with a moving six-band ocean slope field.
- **Bit-Identical Procedural Audio & Rainforest Foley (`score.asm` & `web/synth.c`):** Pure IEEE-754 `float32` rosewood marimba (3 arch-carved modes: $1 : 3.98 : 9.20$) and D Lydian symphonic strings, woven with Minnaert bubble raindrops on leaves, eight-syllable *sabiá-laranjeira* calls, AM-modulated tymbal cicadas, and high-canopy breeze through a 4-line Householder FDN reverb. Each bird call uses two slightly detuned oscillators, pressure-dependent harmonics, a filtered breath attack and curved pitch transitions. Two early reflections feed the forest reverb.

## Motion and verification

The six camera edits use 0.75 s dissolves. Both views use the same animation time and independent camera poses. Rendering is stateless, including when seeking across an edit. The branch graph occupies 2 MiB. Six spare slices store 16-bit heights for the three layers of forest litter. The coastal atlas uses separate subcrowns and a distance-filtered wind field.

After encoding, run `python3 tools/motion.py dist/dossel-720p.mp4 build/motion` with NumPy, Pillow and FFmpeg. It measures all 4,079 adjacent pairs in decoded Y codes, including dissolves. The contact sheets place a fivefold amplified absolute difference below each frame. The report flags frame mean absolute changes exceeding both 1.5 times the centred 25-frame median and that median plus one code. It also flags peak 32 by 24 pixel block mean shifts exceeding twice their median and that median plus 25 codes. Inspect flags for actual movement such as wingbeats. These tests cannot rule out all local shimmer.

## CLI Contract

```text
./build/dossel                 Live 1280x720 SDL2 + OpenGL 4.5 playback with 48 kHz stereo audio (Esc/Q to quit)
./build/dossel <frame>         Render frame 0..4079 headless via EGL (1280x720 RGBA8 top-to-bottom on stdout)
./build/dossel <frame> 4k      Render frame 0..4079 headless via EGL (3840x2160 RGBA8 top-to-bottom on stdout)
./build/dossel video [4k]      Stream all 4,080 frames raw RGBA8 to stdout
./build/dossel audio           Write 68s x 48,000 Hz x 2 ch float32 PCM (score + rainforest foley) to stdout
./build/dossel music           Write 68s x 48,000 Hz x 2 ch float32 PCM (D Lydian marimba & strings) to stdout
```

## Build & Verification

```sh
make            # Build stripped pure-ASM executable (<= 50 KiB target, <= 65,536 B limit)
make check      # Verify size, dynamic libs, CLI args, black end-frames, determinism, audio & 1-frame event sync
make test       # Full check + sequential seek equivalence
make web        # Build standalone build/DOSSEL.html & verify bit-identical WASM audio
node tools/verify_web.cjs  # Offline Chromium check of both WebGL modes
make stills     # Render docs/{floor,trunk,morpho,canopy,morpho_4k}.jpg
make movie      # Encode dist/dossel-720p.mp4 (68s 720p60 H.264 + AAC stereo)
make bench      # Benchmark 720p and 4K frame times on GPU
make package    # Bundle dist/dossel-linux-x86_64.zip
```
