# 31 · Night Shift

A streetlight, two bowler hats and a box of matches. The lamplighter's
shadow has a mind of its own.

![The first match](docs/gaslight.jpg)

## Running the short

Build on Linux x86-64 with NASM, GNU ld, Python 3, SDL2, libc, EGL and OpenGL 4.5.
Run these commands inside NightShift.

```sh
make
./build/nightshift
make check
make movie
make uhd
```

The last two targets use FFmpeg. The command line also accepts a frame number
from 0 to 3839 or `video`, optionally followed by `4k`. Output is top-down
RGBA at 1280×720 or 3840×2160. Both `music` and `audio` write 48 kHz stereo
float32 PCM. Only the latter includes footsteps, breath and match strikes.

## Exposure sheet

| Time | Action |
| --- | --- |
| 00–04 | Brush title and iris |
| 04–10 | A walk cycle loses its reflection |
| 10–21 | Three attempts with a shorter fuse each time |
| 21–30 | Double take, sulk and a bright idea |
| 30–39 | The shadow stretches into a ladder |
| 39–48 | Climb above the rooftops |
| 48–64 | Sharing the light |

The fragment shader draws the figures from curved strokes and filled shapes.
Character poses change twelve times a second, with separate exposures for
the film gate at 24 Hz. The 60 Hz presentation clock follows the audio.
The native and web players share the drawing code and score. No scanned
drawings, fonts, textures, samples or video frames are inputs to the player.

The build assembles a four-partial piano in NASM. A small Python score compiler
packs time, duration, key, velocity, pan and effect into eight bytes per event.
The web edition plays the same tape through a WebAssembly implementation.
The SDL and EGL player shell is adapted from Infinite Press.

![The idea](docs/spark.jpg)
![Climbing out of town](docs/ladder.jpg)
![Coda](docs/stars.jpg)
