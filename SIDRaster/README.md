# 23 · SID & Raster

![SYS 2064 boot and open-border raster break](docs/boot.png)

**42,720 bytes** on the reference build · 64 seconds · 60 fps · Linux x86-64

A Commodore 64 demoscene celebration of the MOS 6510, VIC-II, and SID 6581.
Opening on the unmistakable light-blue and deep-blue BASIC V2 `READY.` screen,
`SYS 2064` slices the borders wide open to unleash parallax starfields,
open-border multicolor sprites, depth-sorted 3D woven rasterbars, a bouncing
DYCP sine scrolltext, 2 × 1 multicolor filter plasma with 3D vector-bobs and a
live 3-voice SID monitor, and a classic cracktro finale.

## Build and play

From this directory, run `make` and then `make run`. The player loops in a
1280 × 720 window. Press **C** to switch between Pixel Perfect and CRT. Press
any other key to quit.

Build with NASM, GNU Make, GNU ld and glibc. Playback needs SDL2 and an EGL
device with OpenGL 4.5. On Ubuntu install `nasm make binutils libc6-dev
libsdl2-2.0-0 libegl1 libgl1` and a graphics driver.

![Depth-sorted woven VIC-II rasterbars and DYCP sine scrolltext](docs/rasters.png)

## The 64-second sequence

| Time | Act |
| --- | --- |
| 00:00 | `SYS 2064` Boot & Border Break — C64 BASIC V2, decruncher stripes, open-border starfield & `"SID & RASTER"` logo |
| 00:16 | Woven Rasterbars & DYCP — 6 depth-sorted 3D VIC-II rasterbars, elastic sine scrolltext & multicolor chessboard floor |
| 00:32 | 6581 Filter Plasma — 2 × 1 multicolor plasma, rotating 3D wireframe/vector-bobs & live SID register/waveform panel |
| 00:48 | Cracktro Finale — open-border 3D sprite rings, `"C64 - VIC-II - SID 6581"` crest & stepped VIC-II fade to black |

[The VIC-II renderer](src/shade.frag) draws a native 320 × 200 frame strictly
in the canonical 16-color Commodore 64 Colodore/Pepto palette (including
authentic 4-step VIC-II luminance fades to pure black at frames 0 and 3839).
Classic C64 techniques — 2 × 1 fat-pixel multicolor blocks mixed with crisp
320 × 200 hires overlays, horizontal `$D020`/`$D021` rasterbars with edge
dither, open-border multicolor sprites, and an 8 × 8 PETSCII-style bitmap
font — are rendered deterministically per frame. A separate
[display pass](src/finish.frag) performs exact integer scaling (3× = 960 × 600
in 720p, 9× = 2880 × 1800 in 4K Pixel Perfect) or simulates curved C64 CRT
phosphors, scanlines, bloom and 1-frame persistence.

![2x1 multicolor C64 plasma, 3D vector-bobs and live SID 6581 panel](docs/plasma.png)

[The 32-bar SID score](src/song.inc) is rendered at 48 kHz stereo by the
[MOS 6581 NASM synthesizer](src/score.asm): sweeping zero-mean PWM pulse lead,
fast 50 Hz 3-note chord arpeggios with metallic ring modulation, a sawtooth
bass routed through a resonant state-variable low-pass/band-pass filter sweep,
and 23-bit SID LFSR noise percussion (plus pitch-swept SID triangle kicks in
`audio` mode). No emulator, external artwork, fonts or recordings are required.

## Export and verification

| Command | Result |
| --- | --- |
| `make check` | Python 3 checks size (≤ 65,536 bytes), SID 6581 stereo & DC offset, `audio` vs `music`, strict 16-color VIC-II palette fidelity, transitions, fades, integer scaling and CRT mode. |
| `make package` | Zip the executable, source, docs and MIT license in `dist/sidraster-linux-x86_64.zip`. |
| `make movie` | 720p60 preview |
| `make uhd` | 4K60 Pixel Perfect and CRT editions |

FFmpeg uses libx264 and AAC by default. Set `NVENC=1` for h264_nvenc and
`OUT=/path/to/directory` to export outside `dist/`. Pixel Perfect centres the
320 × 200 image at 3× (960 × 600) in 720p or 9× (2880 × 1800) in 4K.

![Cracktro finale with open-border sprite rings and C64 crest](docs/finale.png)

The player streams top-down BGRA to stdout. Supply a frame index from 0 to 3839
or `video` for all frames. The optional second argument selects `4k` or `crt`.
Both audio modes write interleaved little-endian float32 stereo (`music` for
the pure SID 6581 chiptune or `audio` for the full mix with pitched SID kicks).

```sh
build/sidraster 3360 4k | ffmpeg -f rawvideo -pix_fmt bgra -s 3840x2160 -i - -frames:v 1 finale.png
build/sidraster music | ffmpeg -f f32le -ar 48000 -ac 2 -i - -c:a pcm_s24le SIDRaster.wav
```

[Series plans](../ROADMAP.md) · [Collection](../README.md) · [MIT license](../LICENSE)
