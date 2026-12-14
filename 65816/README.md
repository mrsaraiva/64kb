# 19 · 65816

![Floating observatory above a Mode 7 sunset cloud sea](docs/clouds.png)

**46,824 bytes** on the reference build · 72 seconds · 60 fps · Linux x86-64

A tribute to the WDC 65816 and the Super Famicom / SNES (Ricoh 5A22, S-PPU,
and SPC700). A celestial observatory drifts above a Mode 7 sea of clouds,
opens its translucent crystal dome with additive Color Math, reveals a
spinning golden astrolabe hall, dives through a hardware Mosaic dissolve
into a glowing sunken temple, and closes on a serene SNES title plate.

| Time | Act | S-PPU & SPC700 highlights |
| --- | --- | --- |
| 00:00 | Cloud Sea & Observatory | HDMA twilight sky, Mode 7 perspective cloud deck, Color Math crystal dome opening with crepuscular light shafts. |
| 00:18 | Celestial Astrolabe Hall | Hardware Mosaic dissolve into a spinning Mode 7 inlaid astrolabe floor, 3D armillary sphere, and aurora curtains. |
| 00:36 | The Sunken Temple | Per-scanline HDMA underwater wave ripple, Mode 7 stone floor with Color Math water caustics, and awakening crystal altar. |
| 00:58 | Title Plate (`65816`) | Translucent SNES RPG window frame, metallic pixel-art `65816` logo with specular sheen, and 16-step `INIDISP` fade-out. |

![Crystal dome opening with additive Color Math light shafts](docs/observatory.png)

## Build and play

Use NASM, GNU Make, GNU ld, glibc, SDL2 and an EGL device with OpenGL 4.5.
On Ubuntu install `nasm binutils make libc6-dev libsdl2-2.0-0 libegl1 libgl1`
and the appropriate graphics driver. Run these commands in this directory.

```sh
make
make run
```

Playback loops in a 1280 × 720 window. Press **C** to switch between
Pixel Perfect and CRT. Any other key closes the player.

- `make check` uses Python 3 to verify the SPC700 score, strict 15-bit BGR
  palette quantization, key scenes, 3×/9× integer scaling, CRT output,
  frame bounds and the 65,536-byte limit.
- `make package` uses zip to bundle the player, source, documentation
  and MIT license in `dist/65816-linux-x86_64.zip`.
- `make movie` writes a 720p60 preview. `make uhd` writes both 4K60 editions.
  These need FFmpeg with libx264 and AAC. Set `NVENC=1` for h264_nvenc
  or `OUT=/path/to/folder` to change the output directory from `dist/`.

![Spinning Mode 7 astrolabe floor and golden armillary sphere](docs/astrolabe.png)

## Inside the player

[The scene shader](src/shade.frag) renders directly into a native
**256 × 224** SNES framebuffer. Every pixel is strictly quantized to the
hardware **15-bit BGR palette** (5 bits per channel with authentic hardware
bit replication `(k << 3) | (k >> 2)`) after 16-step `INIDISP` master
brightness fading. Per-scanline HDMA gradients, isotropic Mode 7 affine
perspective planes, additive subscreen Color Math translucency, and 1×–16×
hardware Mosaic transitions are computed procedurally with zero external
assets.

[The display pass](src/finish.frag) either copies exact 256 × 224 texels at
integer scale (3× in 720p, 9× in 4K) or simulates a curved 4:3 SNES CRT
television with scanlines, RGB phosphor stripes, bloom and 17% previous-frame
persistence.

[Astral Mode 7](src/song.inc) is an original 36-bar score at 120 BPM. The
NASM [SPC700-inspired synthesizer](src/score.asm) combines a Karplus-Strong
celestial harp, warm choir pad, detuned strings, ocarina lead, crystal bell,
bass and timpani through a 4-tap low-pass filtered stereo echo modelled on
the S-DSP hardware echo unit.

![Sunken temple with Mode 7 water caustics and crystal altar](docs/temple.png)

## Raw output

Replace the frame number (0–4319) with `video` to stream all 4,320 frames.
The optional second argument is `4k` or `crt`. Frame data is top-down BGRA.
Both audio modes produce 48 kHz stereo interleaved float32 little endian.
Use `audio` for the complete mix or `music` for the instrumental track.

```sh
build/65816 1620 4k | ffmpeg -f rawvideo -pix_fmt bgra -s 3840x2160 -i - -frames:v 1 astrolabe.png
build/65816 music | ffmpeg -f f32le -ar 48000 -ac 2 -i - -c:a pcm_s24le Astral-Mode-7.wav
```

[Series plans](../ROADMAP.md) · [Collection](../README.md) · [MIT license](../LICENSE)
