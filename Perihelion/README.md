# PERIHELION

**32 seconds of procedural animation and stereo sound in 65,528 bytes.**

[Watch the 4K60 capture on X](https://x.com/msaraivaf/status/2131577197903143358) ·
[Source](src/) · [MIT license](../LICENSE)

![Eight shots from PERIHELION, from the approach to the rings through the final title over the fjord](docs/shots.png)

## Build and run

You need **Linux x86-64 with AVX-512F, AVX-512DQ, AVX2 and FMA** for playback
and rendering. You can assemble the program on a machine without these
extensions. Use `make run` to check the CPU before launch. Running the
executable directly on an unsupported CPU can trigger an illegal instruction.

From the repository root, enter the demo directory.

```sh
cd Perihelion
```

Install GNU Make, NASM, GNU binutils, glibc development files, SDL2 and
GNU libgomp. On Debian 12, use the following packages.

```sh
sudo apt-get update
sudo apt-get install make nasm binutils libc6-dev libsdl2-2.0-0 libgomp1
```

```sh
make
make run
```

Playback loops in a 1280 × 720 window. Press any key to exit. The audio
device must accept 48 kHz stereo. For silent playback, use
`SDL_AUDIODRIVER=dummy make run`.

## Eight bytes to spare

The demo is written entirely in NASM. Both the 720p and native UHD builds
produce a 65,528-byte stripped ELF on the tested toolchains. Each file
includes its ELF headers and tables. The build rejects any player over
65,536 bytes. Measure yours with `stat -c '%n %s' build/perihelion`.

[The linker script](src/layout.ld) groups read-only constants and unwind
metadata ahead of the executable pages. That saves a page of padding with
GNU ld 2.40. The build keeps separate read-only, executable and writable
segments, and a non-executable stack.

The player uses SDL2 for presentation, timing, events and audio, libgomp
for parallel work, and glibc for argument parsing and binary output.
These shared libraries and the runtime buffers are outside the size budget.
The player never reads the images in this README.

## How it works

[main.asm](src/main.asm) generates a noise lattice and coordinates the
renderer. [visual.asm](src/visual.asm) divides the timeline into eight
240-frame shots. Sixteen workers claim scanlines from a shared counter.
Each AVX-512 vector carries sixteen rays, with two samples per pixel.

| Pass | Source and technique |
| --- | --- |
| Ring system | [Planet](src/planet.asm), [weather](src/weather.asm), [moons](src/moons.asm) and [167 foreground rocks](src/debris.asm) |
| Survey ship | [617 components](src/survey.asm), [depth pass](src/vessel.asm) and [hull shading](src/plating.asm) |
| Glacial fjord | [Terrain](src/fjord.asm), [shoreline](src/shore.asm), [comets](src/comets.asm) and [aurora](src/aurora.asm) |
| Orrery | [Nine moving tori](src/machine.asm), [plasma](src/plasma.asm), [orbiting spheres](src/satellites.asm) and [engraving](src/inlay.asm) |
| Light and particles | [Occlusion along light shafts](src/shafts.asm) and [3,840 depth-tested sparks](src/sparks.asm) |
| Transit and lettering | [Rotating gates](src/transit.asm), [trails](src/stream.asm) and [line-segment glyphs](src/title.asm) |
| Finishing | [Lens ghosts and diffraction](src/lens.asm), [three bloom scales, grain and tone mapping](src/optics.asm) |

[score.asm](src/score.asm) synthesizes 16 bars at 120 BPM in memory.
It layers detuned pads, bells and percussion, then applies stereo feedback
delay and soft limiting. The result is 1,536,000 stereo sample pairs.

## Capture and export

Install FFmpeg with libx264 and AAC for MP4 export, and ZIP for packaging.
All commands below run from this directory.

| Command | Output |
| --- | --- |
| `make uhd` | `build/perihelion-4k`, the native 3840 × 2160 player |
| `make movie` | `dist/perihelion-720p60.mp4` |
| `make uploads` | `dist/perihelion-4k60.mp4` and `dist/perihelion-1080p30.mp4` |
| `make package` | `dist/perihelion-linux-x86_64.zip` with both players, source, documentation and license |

Live playback follows a 60 Hz clock and can skip frames. Offline capture
renders all 1,920 frames in order, without a display or audio device.
The UHD build triples the sampling density along each axis and uses a
7680 × 4320 ship depth buffer. Allow about 1 GiB for the renderer plus
encoder memory. The 1080p30 copy comes from the same UHD render via Lanczos
downsampling. Both exports use BT.709 video and 48 kHz stereo audio.

For a still, pass a frame number from 0 through 1919. Each pixel has four
bytes in BGRX order. Discard the padding byte before saving the image.

```sh
./build/perihelion 810 | ffmpeg -f rawvideo -pixel_format bgra \
  -video_size 1280x720 -i - -pix_fmt rgb24 -frames:v 1 build/still.png
```

Use `video` for the full raw frame stream or `audio` for interleaved
little-endian 32-bit floating-point stereo.

```sh
./build/perihelion audio | ffplay -nodisp -autoexit -f f32le -ar 48000 -ac 2 -
```

## Verification

`make check` builds both variants and checks the size limit on every CPU.
It skips the runtime tests if the required CPU features are unavailable.
Use `make test` to require them. The tests sample all eight shots, check
frame boundaries, render a UHD frame and compare the two audio streams.

Tested on a Ryzen 9 9900X with NASM 3.02 and GNU ld 2.47.20260726 on
Fedora, and NASM 2.16.01 and GNU ld 2.40 in a Debian 12 container.

Created by Marcos Saraiva.
