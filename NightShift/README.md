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
| 04–10 | The shadow marches one step too far |
| 10–21 | Three strikes, a ducking streetlight and a flying bowler |
| 21–30 | Double take, sulk and a bright idea |
| 30–39 | A puddle of ink springs up into a ladder |
| 39–48 | Ten steps above the rooftops |
| 48–64 | Sharing the light and a last star for the street |

The fragment shader draws the figures from curved strokes and filled shapes.
Action uses 24 drawings per second, with quieter holds on twos and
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

## Choreography

Five short strides follow the 120 BPM piano, then the shadow takes an extra
step across the rest. Each stance foot cancels the body translation. The
wrists follow open loops, lagging the shoulders by one drawing. Quadratic
strokes keep the sleeves and legs continuous through the bends.

The climb starts at drawing 930 (38.75 seconds). Each step spans twenty
drawings. Hands reach first, the leading boot lands on drawing sixteen,
and the hips follow. Both players use the same step sounds from the score
tape. The heel stays on its rung as the body moves past it.

The bowler leaves the hand at 20⅓ seconds. A slide whistle follows the
flight, with a constant change in pitch slope for two seconds. The second
knock marks the hat settling after the impact.
