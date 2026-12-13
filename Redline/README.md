# 12 · REDLINE

![The red coupe accelerates past the skyline](docs/city.png)

**38,616 bytes** on the reference build · 72 seconds · 60 fps · Linux x86-64

A red coupe leaves the city at sunset. Beyond the tunnel, the highway
skirts the mountains and passes under the approach to an airfield.
The last stretch follows the coast until the car disappears into the sun.

## Build and play

Run `make` followed by `make run` in this directory. Playback loops in a
1280 × 720 window. **C** switches between Pixel Perfect and CRT. Press
any other key to quit.

Build with NASM, GNU Make, GNU ld and glibc. The player needs SDL2 and
an EGL device supporting OpenGL 4.5. On Ubuntu install `nasm make binutils
libc6-dev libsdl2-2.0-0 libegl1 libgl1` and a graphics driver.

![Reflections crossing the road and rear wing](docs/tunnel.png)

## How the road moves

[The renderer](src/shade.frag) draws directly into 320 × 224 pixels.
Every scanline below the horizon gets a road width, centre offset and
distance. Lane dividers, traffic, lights and palm trees follow that same
road. At cruising speed the coupe spans about 64 of the 320 pixels.
The driver looks ahead into bends and shifts away from each passing car.
The body rolls while the tyres stay on the road. The curve straightens for the tunnel, where the renderer also
projects the walls and ceiling. The lamps repeat every fourteen world
units. Evaluating the light at the car's position ties the highlights
on the wing to the bright patches crossing the asphalt.

![First glimpse of the sea at the tunnel exit](docs/exit.png)

The art takes inspiration from Mega Drive racing games. The player runs
on a modern PC. The [display shader](src/finish.frag) either copies
whole pixels or simulates a curved CRT with bloom, scanlines, a phosphor
mask and persistence. The executable generates the cars, scenery,
lettering and audio without external assets.

| Time | Road |
| --- | --- |
| 00:00 | The coupe accelerates through the city |
| 00:14 | Tunnel and overhead lights |
| 00:23 | Sunlight at the exit, then the mountain road |
| 00:40 | Runway lights and an aircraft on approach |
| 00:52 | Palm trees and the coastal highway |
| 01:04 | The camera falls behind |

![Crossing under the approach path](docs/flyover.png)

## Solar Run

[The score](src/song.inc) has 36 bars at 120 bpm. An FM lead gives
way to a repeated arpeggio inside the tunnel. A high response joins
the theme by the coast. The [NASM synthesizer](src/score.asm) generates
the pad, bass, drums, lead and motor glides, with a delayed stereo repeat
on the pitched instruments. The instrumental export leaves out the engines.

## Export and verification

| Command | Result |
| --- | --- |
| `make check` | Python 3 checks size, stereo, bounds, tunnel light timing, scene changes, fades, integer scaling and CRT output. |
| `make package` | Zip the player, source, docs and MIT license in `dist/redline-linux-x86_64.zip`. |
| `make movie` | 720p60 preview |
| `make uhd` | Pixel Perfect and CRT editions at 4K60 |

FFmpeg uses libx264 and AAC by default. Set `NVENC=1` for h264_nvenc or
`OUT=/path/to/folder` to export outside `dist/`. Pixel Perfect centres
the image at 3× (960 × 672) or 9× (2880 × 2016). The black margins
preserve the aspect ratio. For exact pixels, use the raw frames before
H.264 compression.

![The coastal road under the palms](docs/coast.png)

Supply a frame number from 0 to 4319 or `video` for every frame. The
optional second argument selects `4k` or `crt`. Output is top-down BGRA.
Both `audio` and `music` write 48 kHz interleaved float32 little-endian stereo.

```sh
build/redline 1380 4k | ffmpeg -f rawvideo -pix_fmt bgra -s 3840x2160 -i - -frames:v 1 exit.png
build/redline music | ffmpeg -f f32le -ar 48000 -ac 2 -i - -c:a pcm_s24le Solar-Run.wav
```

[Series plans](../ROADMAP.md) · [Collection](../README.md) · [MIT license](../LICENSE)
