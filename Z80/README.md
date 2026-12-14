# 17 · Z80

![Nocturnal clockwork factory driven by 3.58 MHz T-states](docs/factory.png)

**59,120 bytes** on the reference build · 64 seconds · 60 fps · Linux x86-64

A nocturnal clockwork and geometric-neon factory driven by 3.58 MHz T-states —
celebrating the Zilog Z80 and the Sega Master System (Z80 + VDP 315-5124 +
SN76489 PSG). Interlocking tile gears, palette-cycled 1986 Tokyo signage,
pulsing data conveyors, and a horizontal sync sweep revealing the Z80 register
architecture (`AF`, `BC`, `DE`, `HL`, `IX`, `IY`) in stark silhouette.

## Build and play

Run `make` followed by `make run` in this directory. **C** switches between
Pixel Perfect and CRT in the 1280 × 720 player. Any other key exits.

Build with NASM, GNU Make, GNU ld and glibc. The player needs SDL2 and an
EGL device supporting OpenGL 4.5. On Ubuntu install `nasm make binutils
libc6-dev libsdl2-2.0-0 libegl1 libgl1` and your graphics driver.

![1986 Tokyo neon district with per-scanline street reflections](docs/neon.png)

## Master System hardware fidelity

The [VDP scene shader](src/shade.frag) renders strictly at the Sega Master
System's native **256 × 192** resolution (32 × 24 tiles of 8 × 8 pixels) and
quantizes every output pixel to the authentic **6-bit RGB palette** (2 bits per
channel: `0, 85, 170, 255` — 64 possible colours, staying within the 16 BG + 16
sprite CRAM budget per scene). Fade-in and fade-out step down 2-bit CRAM
channels cleanly to pure black on frames 0 and 3839.

| Time | Act | Signature VDP / PSG techniques |
| --- | --- | --- |
| 00:00 | Nocturnal Clockwork Factory | Multi-band per-row horizontal scroll parallax, 8 × 8 Bayer dithered sky, riveted tile gantries, conveyor Z80 DIP-40 sprites |
| 00:16 | 1986 Tokyo Neon District | CRAM palette-cycled chasing neon signboards, elevated monorail sprite, per-scanline wavy street reflection |
| 00:32 | Interlocking T-State Gears | 7 mathematically meshing pixel-art gears, raster-split PCB backplane, rocking escapement & beat sparks |
| 00:48 | Z80 Silicon Architecture | DIP-40 bond pads, `AF` / `BC` / `DE` / `HL` / `IX` / `IY` / `ALU` / `CTRL` die floorplan, blazing H-Sync raster sweep |

![Interlocking T-state gears over a raster-split PCB backplane](docs/gears.png)

The [CRT pass](src/finish.frag) samples the previous frame for phosphor
persistence and adds aperture grille stripes, scanlines, bloom and screen
curvature.

The [SN76489 PSG synthesizer](src/score.asm) and [64-second score](src/song.inc)
(*3.58 MHz Nocturne*) render 48 kHz stereo float32 audio directly in x86-64
assembly: three 50% square-wave tone channels (lead, 16th-note arpeggios,
octave-jumping bass) plus a 15-bit tapped-LFSR white/periodic noise channel and
an optional clock/H-Sync SFX layer (`audio` vs `music`).

![Z80 silicon die floorplan illuminated by the horizontal sync sweep](docs/silicon.png)

## Exports and checks

| Command | Result |
| --- | --- |
| `make check` | Python 3 verifies stereo PSG audio, 6-bit RGB levels, 32-colour CRAM budget, pure-black fade bounds, 720p/4K integer scaling, and CRT output. |
| `make package` | Zip the player, source, docs and license in `dist/z80-linux-x86_64.zip`. |
| `make movie` | 720p60 preview |
| `make uhd` | Pixel Perfect and CRT editions in 4K60 |

FFmpeg uses libx264 and AAC. Set `NVENC=1` for h264_nvenc or
`OUT=/path/to/folder` to export outside `dist/`. Pixel Perfect centres
the art at 3× (768 × 576) or 11× (2816 × 2112).

The player writes top-down BGRA frames to stdout. Supply a frame number
from 0 to 3839 or `video` for the full 64-second run. An optional second
argument selects `4k` or `crt`. Both `music` and `audio` output interleaved
float32 little-endian stereo.

```sh
build/z80 3357 4k | ffmpeg -f rawvideo -pix_fmt bgra -s 3840x2160 -i - -frames:v 1 silicon.png
build/z80 music | ffmpeg -f f32le -ar 48000 -ac 2 -i - -c:a pcm_s24le z80_psg.wav
```

[Series plans](../ROADMAP.md) · [Collection](../README.md) · [MIT license](../LICENSE)
