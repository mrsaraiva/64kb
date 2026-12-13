# 08 · THE LAST LIGHTHOUSE

![The first light of dawn over the flotilla](docs/beam.png)

**34,536 bytes** on the reference build · 64 seconds · 60 fps · Linux x86-64

A lightkeeper walks out into a storm with a single lantern. Near the top of
the tower he catches a glimpse of a ship. Only when the lamp sweeps
across the sea does he learn how many people have been waiting for him.

The film contains lightning flashes at 3, 12, 24, 36 and 38 seconds.

## Build and play

From this directory, run `make` and then `make run`. The player loops in
a 1280 × 720 window. Press **C** to switch between Pixel Perfect and
CRT. Press any other key to quit.

Build with NASM, GNU Make, GNU ld and glibc. Playback needs SDL2 and
an EGL device with OpenGL 4.5. On Ubuntu install `nasm make binutils
libc6-dev libsdl2-2.0-0 libegl1 libgl1` and a graphics driver.

![The keeper on the breakwater](docs/crossing.png)

## The clock in the tower

| Time | Scene |
| --- | --- |
| 00:00 | The moon, the unlit tower and the title |
| 00:08 | A walk across the breakwater |
| 00:17.5 | 127 steps past chains, gears and arched windows |
| 00:34 | Lightning over the listing liner |
| 00:40 | The keeper throws the switch |
| 00:46 | The beam reveals the fleet, then the sky begins to lighten |

[The renderer](src/shade.frag) paints a 256 × 240 image using 24 colours,
a 4 × 4 ordered dither, tiled masonry, four walk poses and procedural waves.
The light reaches each sail according to the angle between the mast and
the lamp. The thirty boats roll with the sea. Their mast lights answer in
sequence. A separate [display pass](src/finish.frag) scales the image or
simulates phosphors, curved glass, scanlines, bloom and persistence.

![A lantern and the stair counter](docs/stairs.png)

[Soundings](src/song.inc) is an original 32-bar chiptune. Two pulse
oscillators play the call and the running arpeggio. A stepped triangle
plays bass. One noise source supplies percussion, wind and thunder through
different filters. Each 6,000-sample row lasts one eighth of a second,
the same interval as a step. The [NASM synthesizer](src/score.asm)
renders stereo at 48 kHz. The engine borrows its SDL and EGL player
from [Aquarela](../Aquarela/). The 8-bit aesthetic runs on a modern PC.
No console emulator, external artwork, fonts or recordings are required.

## Export and verification

| Command | Result |
| --- | --- |
| `make check` | Python 3 checks size, audio, frame bounds, step counter, scene changes, fades and both display modes. |
| `make package` | Zip the executable, source, docs and MIT license in `dist/lighthouse-linux-x86_64.zip`. |
| `make movie` | 720p60 preview |
| `make uhd` | 4K60 Pixel Perfect and CRT editions |

FFmpeg uses libx264 and AAC by default. Set `NVENC=1` for h264_nvenc
and `OUT=/path/to/directory` to export outside `dist/`. Pixel Perfect
centres the picture at 3× (768 × 720) or 9× (2304 × 2160). The black
sides preserve the shape of the pixels. For exact colour values, use
the raw frames before H.264 encoding.

![A flash over the ship](docs/lightning.png)

The player streams top-down BGRA to stdout. Supply a frame index from
0 to 3839 or `video` for all frames. The optional second argument selects
`4k` or `crt`. Both audio modes write interleaved little-endian float32
stereo. Use `music` for the instrumental or `audio` for the full mix.

```sh
build/lighthouse 3580 4k | ffmpeg -f rawvideo -pix_fmt bgra -s 3840x2160 -i - -frames:v 1 dawn.png
build/lighthouse music | ffmpeg -f f32le -ar 48000 -ac 2 -i - -c:a pcm_s24le Soundings.wav
```

[Series plans](../ROADMAP.md) · [Collection](../README.md) · [MIT license](../LICENSE)
