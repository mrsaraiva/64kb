# 09 · POCKET UNIVERSE

![A child in a yellow raincoat watches a tiny ocean](docs/drop.png)

**38,624 bytes** on the reference build · 48 seconds · 60 fps · Linux x86-64

A butterfly pauses above a leaf. In a drop of rain, jellyfish drift past a
school of fish. Go a little deeper and a city comes into focus. In the
heart of a spiral galaxy, a child is looking into a drop of rain.

## Build and play

Run `make` followed by `make run` in this directory. **C** switches between
Pixel Perfect and CRT in the 1280 × 720 player. Any other key exits. Let
it run for a second lap to see how the galaxy connects to the garden.

Build with NASM, GNU Make, GNU ld and glibc. The player needs SDL2 and an
EGL device supporting OpenGL 4.5. On Ubuntu install `nasm make binutils
libc6-dev libsdl2-2.0-0 libegl1 libgl1` and your graphics driver.

![An ocean inside the raindrop](docs/ocean.png)

## Six worlds in a circle

The [scene shader](src/shade.frag) works on a 256 × 192 grid and quantizes
each component to four levels, giving 64 possible colours. These are
Master System-inspired constraints for a modern PC. All the art and
sound come from the executable.

| Time | World | New voice in the score |
| --- | --- | --- |
| 00:00 | Garden | Bell melody |
| 00:08 | Ocean | Stepped triangle bass |
| 00:16 | Microorganisms | Plucked arpeggio |
| 00:24 | Sunset city | Sustained harmony |
| 00:32 | Planets | Pulse accents |
| 00:40 | Spiral galaxy | High answering phrase |

![The train and the setting sun](docs/city.png)

Watch the child shift focus from the butterfly to the drop. Below the
surface, the turtle paddles past the jellyfish. A membrane divides
around two nuclei in the next world.

Each world is already moving inside the previous one. A fragment inside
the droplet gets a new set of coordinates, with refraction near the rim.
The shader can visit up to four nested levels per pixel. As the rim leaves
the screen, magnification settles at 1× and the next world takes over.
The [CRT pass](src/finish.frag) samples frame 2879 for persistence at frame
zero. It adds phosphor stripes, scanlines, bloom and curvature.

[Refraction](src/song.inc) uses six variations of an eight-second phrase.
The [NASM synthesizer](src/score.asm) writes each note and its stereo echo
into a circular 48 kHz buffer. Tails from the last bar wrap into the first
bar. The live player loops without a fade. A separate video player may
pause while reopening the exported MP4.

![The garden inside the galaxy](docs/spiral.png)

## Exports and checks

| Command | Result |
| --- | --- |
| `make check` | Python 3 checks audio, the loop boundary, palette levels, frame bounds, scaling and CRT output. |
| `make package` | Zip the player, source, docs and license in `dist/universe-linux-x86_64.zip`. |
| `make movie` | 720p60 preview |
| `make uhd` | Pixel Perfect and CRT editions in 4K60 |

FFmpeg uses libx264 and AAC. Set `NVENC=1` for h264_nvenc or
`OUT=/path/to/folder` to export outside `dist/`. Pixel Perfect centres
the art at 3× (768 × 576) or 11× (2816 × 2112). Use raw frames for exact
pixels before lossy H.264 encoding.

The player writes top-down BGRA frames to stdout. Supply a frame number
from 0 to 2879 or `video` for the whole loop. An optional second argument
selects `4k` or `crt`. Both `music` and `audio` output interleaved float32
little-endian stereo. The full mix adds rising water tones.

```sh
build/universe 2460 4k | ffmpeg -f rawvideo -pix_fmt bgra -s 3840x2160 -i - -frames:v 1 galaxy.png
build/universe music | ffmpeg -f f32le -ar 48000 -ac 2 -i - -c:a pcm_s24le Refraction.wav
```

[Series plans](../ROADMAP.md) · [Collection](../README.md) · [MIT license](../LICENSE)
