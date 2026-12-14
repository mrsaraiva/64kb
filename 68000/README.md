# 18 · 68000

![Blast Corridor with chrome 68000 emblem and live register HUD](docs/corridor.png)

**50,904 bytes** on the reference build · 72 seconds · 60 fps · Linux x86-64

A 64 KiB Sega Mega Drive / Genesis demoscene tribute to the Motorola 68000,
YM7101 VDP, YM2612 FM synthesizer and SN76489 PSG. Four 18-second acts drive
dual scroll planes, per-scanline horizontal scroll, per-column vertical scroll,
Shadow/Highlight mode and checkerboard/vertical-stripe dithering at native
320 × 224 resolution.

## Build and play

Run `make` followed by `make run` in this directory. Playback loops in a
1280 × 720 window. **C** switches between Pixel Perfect and CRT. Press
any other key to quit.

Build with NASM, GNU Make, GNU ld and glibc. The player needs SDL2 and
an EGL device supporting OpenGL 4.5. On Ubuntu install `nasm make binutils
libc6-dev libsdl2-2.0-0 libegl1 libgl1` and a graphics driver.

![Neon industrial skyline reflected in scanline-rippled harbor water](docs/water.png)

## YM7101 VDP hardware discipline

[The renderer](src/shade.frag) draws directly into **320 × 224** pixels (H40 mode).
Every color is stored in **9-bit RGB** (3 bits per channel: 8 levels per channel,
512 possible colors) across **4 × 16-color CRAM sub-palettes** (≤ 61 simultaneous
colors per frame). Gradients and translucency use classic Mega Drive **2 × 2
checkerboard** and **vertical-stripe dithering**, paired with authentic
**Shadow / Highlight** half-brightness and boosted-highlight passes and stepped
3-bit palette fades.

| Time | Act | Signature VDP Effects |
| --- | --- | --- |
| 00:00 | Blast Corridor | Per-scanline curved metallic tunnel, 16 px per-column V-scroll ribs, Shadow/Highlight arches, live `D0`/`A0` HUD |
| 00:18 | Neon Waterline | Dual-plane industrial skyline, Highlight searchlights, per-scanline H-scroll rippled water reflection in Shadow mode |
| 00:36 | Chrome Spheres | Column-scroll copper bars, perspective checkerboard floor, depth-sorted chrome spheres with Shadow casts & Highlight glints |
| 00:54 | 68000 Bus Finale | Perspective 24-bit/16-bit silicon bus highway, live `D0–D7` / `A0–A7` register flanks, giant chrome `68000` emblem |

![Spinning chrome spheres over a perspective checkerboard floor](docs/chrome.png)

## Blast Bus 68K (YM2612 FM + SN76489 PSG)

[The score](src/song.inc) spans 36 bars at 120 bpm (72.0 seconds exact, 9 bars
per act). The [NASM synthesizer](src/score.asm) generates punchy YM2612-style
FM slap bass (fast-decaying 3:1 modulation index), 2:1 FM brass stabs, 3:1
metallic FM lead with stereo ping-pong delay, 5:1 glassy FM bells, FM kick,
LFSR-style snare/hat percussion and authentic 50% duty SN76489 PSG square-wave
arpeggios. The `music` export omits the act-transition bus sweeps.

![68000 bus finale with D0-D7 and A0-A7 register architecture banks](docs/finale.png)

## Export and verification

| Command | Result |
| --- | --- |
| `make check` | Python 3 checks binary size ≤ 65,536 bytes, stereo bounds, strict 9-bit RGB levels, ≤ 61 colors/frame, scene diversity, pure-black fades, integer scaling and CRT output. |
| `make package` | Zip the player, source, docs and MIT license in `dist/68000-linux-x86_64.zip`. |
| `make movie` | 720p60 preview |
| `make uhd` | Pixel Perfect and CRT editions at 4K60 |

Supply a frame number from `0` to `4319` or `video` for every frame. The
optional second argument selects `4k` or `crt`. Output is top-down BGRA.
Both `audio` and `music` write 48 kHz interleaved float32 little-endian stereo.

```sh
build/68000 1440 4k | ffmpeg -f rawvideo -pix_fmt bgra -s 3840x2160 -i - -frames:v 1 water.png
build/68000 music | ffmpeg -f f32le -ar 48000 -ac 2 -i - -c:a pcm_s24le Blast-Bus-68K.wav
```

[Series plans](../ROADMAP.md) · [Collection](../README.md) · [MIT license](../LICENSE)
