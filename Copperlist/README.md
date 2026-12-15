# 20 · Copperlist

![Copper Horizon with Boing sphere, Copper bars and chrome COPPERLIST banner](docs/boing.png)

**55,008 bytes** on the reference build · 72 seconds · 60 fps · Linux x86-64

A 64 KiB Commodore Amiga 500 OCS/ECS demoscene tribute to the Motorola 68000,
Copper coprocessor, Blitter, Dual Playfield hardware and Paula 4-channel stereo
DAC. Four 18-second acts run at native PAL lores **320 × 256** resolution using
strictly the Amiga's **12-bit RGB** palette (4,096 colors).

## Build and play

Run `make` followed by `make run` in this directory. Playback loops in a
1280 × 720 window (`2×` = `640 × 512` centered). **C** switches between
Pixel Perfect and Commodore 1084S CRT mode. Press any other key to quit.

Build with NASM, GNU Make, GNU ld and glibc. The player needs SDL2 and
an EGL device supporting OpenGL 4.5. On Ubuntu install `nasm make binutils
libc6-dev libsdl2-2.0-0 libegl1 libgl1` and a graphics driver.

![Dual Playfield Citadel with two independent scrolling bitplane layers](docs/playfield.png)

## Amiga 500 OCS hardware discipline

[The renderer](src/shade.frag) draws directly into **320 × 256** pixels (PAL
lores), scaling cleanly by exact integer factors (`2×` = `640 × 512` in 720p,
`8×` = `2560 × 2048` in 4K). Every pixel in Pixel Perfect mode strictly hits
the **12-bit RGB** register space (`0..15` per channel, `{0, 17, 34, ..., 255}`),
paired with ordered 2 × 2 Bayer dithering and stepped 16-level 4-bit palette
fades.

| Time | Act | Signature OCS Effects |
| --- | --- | --- |
| 00:00 | Copper Horizon | Per-scanline `COLOR00` sky & depth-sorted metallic Copper bars, perspective checkered floor, spinning Boing sphere with dithered shadow, beveled chrome `COPPERLIST` banner |
| 00:18 | Dual Playfield Citadel | Independent 3+3 bitplane Dual Playfield parallax (twilight mountain spires + foreground cyber-gothic steel lattice & scrolling data towers), Copper-banded moon, weaving Blitter energy orbs |
| 00:36 | Blitter Bob Swarm | 24 depth-sorted 3D-projected glossy metallic Blitter bobs with motion trails, specular glints, and mirrored Copper-plasma floor reflections |
| 00:54 | OCS Finale & Greets | Full-screen Copperlist rainbow spectacle, `AMIGA 500 · OCS · PAULA 4CH` emblem, live 4-channel ProTracker VU meters (`CH1 L · CH2 R · CH3 R · CH4 L`), wave-scrolling greets ticker |

![3D Lissajous Blitter Bob Swarm over reflective Copper-plasma floor](docs/bobs.png)

## Paula 4-Channel ProTracker Audio

[The score](src/song.inc) spans 36 bars at 120 bpm (72.0 seconds exact, 9 bars
per act). The [NASM synthesizer](src/score.asm) models Paula's iconic
hard-panned **L-R-R-L** stereo topology (`CH1 L` punchy MOD bass & breakbeat
kick, `CH2 R` crisp chord stabs & snare, `CH3 R` soaring ProTracker synth lead,
`CH4 L` arpeggiated Amiga chimes & hats) warmed through a 1-pole Amiga 500
LED low-pass filter. The `music` export omits the act-transition Copper sweeps.

![OCS Finale with AMIGA 500 emblem and live 4-channel ProTracker VU meters](docs/finale.png)

## Export and verification

| Command | Result |
| --- | --- |
| `make check` | Python 3 checks binary size ≤ 65,536 bytes, Paula stereo & DC bounds, strict 12-bit RGB levels, scene diversity, pure-black fades, `2×`/`8×` integer scaling and CRT output. |
| `make package` | Zip the player, source, docs and MIT license in `dist/Copperlist-linux-x86_64.zip`. |
| `make movie` | 720p60 preview |
| `make uhd` | Pixel Perfect and CRT editions at 4K60 |

Supply a frame number from `0` to `4319` or `video` for every frame. The
optional second argument selects `4k` or `crt`. Output is top-down BGRA.
Both `audio` and `music` write 48 kHz interleaved float32 little-endian stereo.

```sh
build/copperlist 1440 4k | ffmpeg -f rawvideo -pix_fmt bgra -s 3840x2160 -i - -frames:v 1 playfield.png
build/copperlist music | ffmpeg -f f32le -ar 48000 -ac 2 -i - -c:a pcm_s24le Copperlist-Paula.wav
```

[Series plans](../ROADMAP.md) · [Collection](../README.md) · [MIT license](../LICENSE)
