# 13 · MEMORY CARD

![Memory Card](docs/sunset.png)

**38,624 bytes** on the reference build · 90 seconds · 60 fps

Two children play in 1998. Fly through a memory card and come back to the same room thirty years later.

The children lean with the ship on the screen. At 20 seconds the card
opens onto a gorge built from shared edges between projected slices.
The flight crosses the water at sunset and reaches a belt of revolving
asteroids at 44 seconds. At 68 seconds the camera returns to the room.
Watch the fan, the plant and the shaft of light from the window.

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
