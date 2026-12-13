# 13 · MEMORY CARD

![Memory Card](docs/sunset.png)

**30,432 bytes** on the reference build · 90 seconds · 60 fps

Two children play in 1998. Fly through a memory card and come back to the same room thirty years later.

At 20 seconds the card opens onto a canyon. At 44 seconds the folded wings carry you through a belt of rocks. The mountains and rocks use the same projected triangles, with affine colour interpolation and a 32 × 32 procedural texture. The camera returns to the room at 68 seconds.

![Flight](docs/flight.png)

## Build and play

Run `make` and `make run` on Linux x86-64 with NASM, GNU ld, SDL2, EGL
and an OpenGL 4.5 render device. Press C to switch between integer scaling
and CRT. Any other key exits. The internal image is 320 × 240 with
ordered dithering. All art and the stereo FM score **Slot Two** are generated
at runtime. The score uses the sequencer from Redline.

Run `make check` with Python 3 or `make package` with zip. Use `make movie`
for 720p60 or `make uhd` for both 4K60 presentations with FFmpeg.
`build/memorycard audio` writes stereo 48 kHz float32 samples.
`build/memorycard 600` writes a 1280 × 720 BGRA frame at ten seconds.

The browser edition builds from the same shaders and song table via
[the web gallery](../site/).
