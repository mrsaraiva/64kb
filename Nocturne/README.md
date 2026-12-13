# 15 · NOCTURNE

![Nocturne](docs/cathedral.png)

**34,520 bytes** on the reference build · 84 seconds · 60 fps

A black cat leaps across snowy rooftops. Books take flight, stairs turn in midair and a familiar hand waits at dawn.

Paw placement follows the distance travelled along the roofs. Each stride
has a planted phase and a swing phase. The cat crouches before jumping,
reaches across the alley and kicks up snow on landing. In the library
and the opera it stops to look up. At dawn the same pose system takes
the cat from its last steps to sleep beneath a familiar hand.

![A cup of tea and a sleeping cat at dawn](docs/home.png)

![Moon](docs/moon.png)

## Build and play

Run `make` and `make run` on Linux x86-64 with NASM, GNU ld, SDL2, EGL
and an OpenGL 4.5 render device. Press C to switch between integer scaling
and CRT. Any other key exits. The internal image is 320 × 240 with
ordered dithering. All art and the stereo FM score **Velvet Paws** are generated
at runtime. The score uses the sequencer from Redline.

Run `make check` with Python 3 or `make package` with zip. Use `make movie`
for 720p60 or `make uhd` for both 4K60 presentations with FFmpeg.
`build/nocturne audio` writes stereo 48 kHz float32 samples.
`build/nocturne 600` writes a 1280 × 720 BGRA frame at ten seconds.

The browser edition builds from the same shaders and song table via
[the web gallery](../site/).
