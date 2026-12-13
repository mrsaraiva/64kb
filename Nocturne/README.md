# 15 · NOCTURNE

![Nocturne](docs/cathedral.png)

**26,328 bytes** on the reference build · 84 seconds · 60 fps

A black cat leaps across snowy rooftops. Books take flight, stairs turn in midair and a familiar hand waits at dawn.

The stride follows a five-second roof cycle. The train crosses in the second cycle after the opening ten seconds. At 24 seconds the library opens, followed by stained glass, the opera and the last leap home. The melody moves between high bells and a lower reed-like FM voice.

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
