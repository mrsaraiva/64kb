# 14 · THE FLOATING KINGDOM

![The Floating Kingdom](docs/kingdom.png)

**26,344 bytes** on the reference build · 96 seconds · 60 fps

Follow an airship through an eclipse. Below the clouds, the roots of the floating cities have a secret.

Three depth layers slide past a flag tower, turning sails and waterfalls. Watch the smaller creatures cross the sun around 48 seconds, then follow the balloon down through the cloud deck. The last island rides on a whale.

![Whale](docs/whale.png)

## Build and play

Run `make` and `make run` on Linux x86-64 with NASM, GNU ld, SDL2, EGL
and an OpenGL 4.5 render device. Press C to switch between integer scaling
and CRT. Any other key exits. The internal image is 320 × 240 with
ordered dithering. All art and the stereo FM score **Whalefall** are generated
at runtime. The score uses the sequencer from Redline.

Run `make check` with Python 3 or `make package` with zip. Use `make movie`
for 720p60 or `make uhd` for both 4K60 presentations with FFmpeg.
`build/floatingkingdom audio` writes stereo 48 kHz float32 samples.
`build/floatingkingdom 600` writes a 1280 × 720 BGRA frame at ten seconds.

The browser edition builds from the same shaders and song table via
[the web gallery](../site/).
