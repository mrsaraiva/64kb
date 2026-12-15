# 21 · Dot Matrix

![Rain-streaked station on the pocket night line](docs/station.png)

**50,912 bytes** on the reference build · 64 seconds · 60 fps · Linux x86-64

A silent storm on a pocket night train, rendered for the original 1989 Nintendo
Game Boy (DMG-01) at native `160 × 144` resolution in strictly 4 olive LCD
shades (`#9BBC0F`, `#8BAC0F`, `#306230`, `#0F380F`). A lone traveler boards an
arriving commuter train at a rain-streaked wooden station, watches coastal pines
and distant harbor lights slip past rain-beaded windows, crosses a tall stone
viaduct above a storm-tossed sea as lightning inverts the `BGP` palette, and
emerges from a mountain tunnel into clearing mist over sunrise rice fields.

## Build and play

From this directory, run `make` and then `make run`. The player loops in a
1280 × 720 window. Press **C** to switch between Pixel Perfect and DMG Dot-Matrix
LCD mode. Press any other key to quit.

Build with NASM, GNU Make, GNU ld and glibc. Playback needs SDL2 and an EGL
device with OpenGL 4.5. On Ubuntu install `nasm make binutils libc6-dev
libsdl2-2.0-0 libegl1 libgl1` and a graphics driver.

![Inside the night-train carriage](docs/carriage.png)

## The 64-second sequence

| Time | Act |
| --- | --- |
| 00:00 | Rain-Streaked Station — lone traveler, wooden canopy lantern, blinking crossing signal, arriving train & `DOT MATRIX` cart title |
| 00:16 | Inside the Carriage — swaying hand-straps, rain-beaded windows, multi-band coastal parallax & cozy seated traveler |
| 00:32 | Viaduct Over the Storm Sea — 4-car pocket train crossing 5 stone arches above crashing dithered waves & `BGP`-inverted lightning |
| 00:48 | Dawn Tunnel & Arrival — emerging into clearing morning mist, sunrise rice paddies & `DMG-01 · 160X144 · 4 SHADES` finale card |

[The DMG-01 PPU renderer](src/shade.frag) draws every frame at native `160 × 144`
using only the 4 canonical olive LCD shades with 4 × 4 Bayer dithering, diagonal
rain layers, crisp 8 × 8 / 4 × 6 bitmap typography, authentic 4-step `BGP`
register fades (ending in power-off black on frames `0` and `3839`), and `BGP`
palette inversion on storm lightning strikes. A separate [display pass](src/finish.frag)
performs exact integer scaling (`5×` = `800 × 720` in 720p, `15×` = `2400 × 2160`
in 4K Pixel Perfect) or simulates the 1989 supertwist nematic (STN) dot-matrix
LCD with subpixel matrix gaps, drop-shadowed liquid crystal cells, slow-response
persistence ghosting, and an olive-gray bezel with battery LED.

![Stone viaduct over the storm sea](docs/viaduct.png)

[Nocturne on the Pocket Line](src/song.inc) is an original 32-bar chiptune
nocturne rendered at 48 kHz stereo by the [DMG-01 4-channel APU synthesizer](src/score.asm):
Pulse 1 (12.5% / 25% / 50% duty with `NR10` pitch-sweep accents), Pulse 2 with
opposite `NR51` stereo panning, Channel 3 4-bit 32-step custom Wave RAM (warm
bass/pad and gritty storm wave), and Channel 4 15-bit / 7-bit LFSR noise
percussion. The full `audio` mix layers a filtered stereo LFSR rainbed, rhythmic
rail-clack, and distant Act III storm thunder over the pure 4-channel `music` score.

## Export and verification

| Command | Result |
| --- | --- |
| `make check` | Python 3 checks size (≤ 65,536 bytes), DMG-01 APU stereo audio, `audio` vs `music` difference, strict 4-shade olive palette fidelity, `BGP` inversion, fades, integer scaling (`5×`/`15×`) and LCD mode. |
| `make package` | Zip the executable, source, docs and MIT license in `dist/dotmatrix-linux-x86_64.zip`. |
| `make movie` | 720p60 preview |
| `make uhd` | 4K60 Pixel Perfect and DMG LCD editions |

FFmpeg uses libx264 and AAC by default. Set `NVENC=1` for h264_nvenc and
`OUT=/path/to/directory` to export outside `dist/`. Pixel Perfect centres the
`160 × 144` image at `5×` (`800 × 720`) or `15×` (`2400 × 2160`) with black
pillarboxes.

![Dawn tunnel and sunrise arrival](docs/dawn.png)

The player streams top-down BGRA to stdout. Supply a frame index from `0` to
`3839` or `video` for all frames. The optional second argument selects `4k` or
`crt` (DMG Dot-Matrix LCD). Both audio modes write interleaved little-endian
float32 stereo (`music` for the 4-channel DMG score or `audio` for the full mix
with rain, rail-clack and storm thunder).

```sh
build/dotmatrix 3420 4k | ffmpeg -f rawvideo -pix_fmt bgra -s 3840x2160 -i - -frames:v 1 dawn.png
build/dotmatrix music | ffmpeg -f f32le -ar 48000 -ac 2 -i - -c:a pcm_s24le DotMatrix.wav
```

[Series plans](../ROADMAP.md) · [Collection](../README.md) · [MIT license](../LICENSE)
