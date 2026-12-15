# 22 · Shibuya 1994

![Rainy Shibuya Scramble Crossing with 109 tower, vertical neon and umbrellas](docs/scramble.png)

**55,016 bytes** on the reference build · 72 seconds · 60 fps · Linux x86-64

A 64 KiB **NEC PC-9801** demoscene tribute to 1990s Japanese 16-color high-resolution
pixel art and **OPNA YM2608** FM city-pop synthesis. Four continuous acts follow
a rainy autumn night in 1994 Shibuya — from the neon-drenched Scramble Crossing
up to a warm 5th-floor kissaten window overlooking the elevated Yamanote Line —
drawn at native **640 × 400** resolution in strictly **16 simultaneous colors**
from the PC-9801's 12-bit RGB (4,096-color) palette.

## Build and play

Run `make` followed by `make run` in this directory. Playback loops in a
1280 × 720 window. **C** switches between Pixel Perfect and high-res PC-98 CRT.
Press any other key to quit.

Build with NASM, GNU Make, GNU ld and glibc. The player needs SDL2 and
an EGL device supporting OpenGL 4.5. On Ubuntu install `nasm make binutils
libc6-dev libsdl2-2.0-0 libegl1 libgl1` and a graphics driver.

![5th-floor kissaten counter with steaming coffee cup, spinning vinyl and rainy window](docs/cafe.png)

## NEC PC-9801 hardware discipline

[The renderer](src/shade.frag) draws directly into **640 × 400** pixels (1×
centered in 720p, 5× integer-scaled to 3200 × 2000 in 4K Pixel Perfect). Every
pixel comes from a single **16-color 12-bit RGB palette** (4 bits per channel:
16 levels `0, 17, …, 255` from 4,096 possible colors). Atmospheric lamp halos,
wet asphalt neon reflections, wood grain, and coffee steam use classic PC-98
**4 × 4 Bayer dithering** paired with razor-sharp **1 px dark linework** and
authentic **12-bit stepped palette fades** (`$A8–$AE` register style) to pure
black on frames `0` and `4319`.

| Time | Act | Signature PC-9801 Visuals |
| --- | --- | --- |
| 00:00 | Rainy Scramble | High-angle Shibuya Crossing, cylindrical `109` tower, vertical kanji/katakana neon signs mirrored in wet asphalt, animated umbrellas, `"SHIBUYA 1994"` title plate |
| 00:18 | The 5th-Floor Café | Mahogany kissaten window counter, brass pendant lamp casting dithered amber light pools, steaming porcelain cup, spinning vinyl turntable, rain sliding down glass |
| 00:38 | Yamanote Line Passing | Elevated silver-and-lime-green JR Yamanote Line train gliding across the concrete viaduct, lit passenger windows sweeping warm reflections across the sill and cup |
| 00:56 | Last Cup & Midnight Rain | Close-up vinyl and last steaming cup before the clearing Tokyo skyline and distant Tokyo Tower, sleek PC-98 status frame, 12-bit stepped fade to black |

![Elevated JR Yamanote Line train gliding past the rainy kissaten window](docs/yamanote.png)

## Midnight Kissaten (OPNA YM2608 FM + SSG + Rhythm)

[The score](src/song.inc) spans 36 bars at 120 bpm (72.0 seconds exact) of
late-night 1994 Tokyo city-pop and kissaten jazz-lounge harmony (`Fmaj9`,
`Cmaj9`, `Am9`, `Dm9`, `G13`, `Ebmaj9`). The [NASM synthesizer](src/score.asm)
models OPNA YM2608 2-operator FM electric piano (fast-decaying Rhodes tine
shimmer with stereo ping-pong delay), smooth fretless FM bass, warm slow-attack
synth strings, silky 3:1 FM Tokyo lead, 4:1 FM vibraphone chimes, brushed
snare/hi-hat rhythm, and one-pole low-passed Tokyo rain ambience + distant
Yamanote rail rumble (`audio` mode; omitted in `music` mode).

![Close-up of the last cup, spinning vinyl, Tokyo Tower and PC-9801 status bar](docs/midnight.png)

## Export and verification

| Command | Result |
| --- | --- |
| `make check` | Python 3 checks binary size ≤ 65,536 bytes, stereo OPNA bounds & near-zero DC, strict 12-bit RGB levels, ≤ 16 unique colors/frame across all acts and fades, pure-black frames `0` & `4319`, integer scaling (`1×` 720p vs `5×` 4K) and CRT output. |
| `make package` | Zip the player, source, docs and MIT license in `dist/Shibuya1994-linux-x86_64.zip`. |
| `make movie` | 720p60 preview |
| `make uhd` | Pixel Perfect and CRT editions at 4K60 |

Supply a frame number from `0` to `4319` or `video` for every frame. The
optional second argument selects `4k` or `crt`. Output is top-down BGRA.
Both `audio` and `music` write 48 kHz interleaved float32 little-endian stereo.

```sh
build/shibuya1994 1560 4k | ffmpeg -f rawvideo -pix_fmt bgra -s 3840x2160 -i - -frames:v 1 cafe.png
build/shibuya1994 music | ffmpeg -f f32le -ar 48000 -ac 2 -i - -c:a pcm_s24le Shibuya-1994-OPNA.wav
```

[Series plans](../ROADMAP.md) · [Collection](../README.md) · [MIT license](../LICENSE)
