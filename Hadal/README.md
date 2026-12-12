# HADAL

A pulse of light travels through a colony of drifting animals. A whale
crosses the light, rolls overhead and leaves two spirals in its wake.

![A whale crosses the glowing colony](docs/passage.jpg)

**34,608 bytes** · 56 seconds · x86-64 assembly and GLSL · Linux

The Fedora build includes the shaders, instruments, score and ELF headers.
The player generates all 3,360 frames and 2,688,000 stereo sample pairs.
The JPEGs here are captures for documentation. No external assets are loaded.

## The passage

Over the first 16 seconds a single bell pulses and drifts into a field of
203 jellyfish. Each rotating plane carries an analytic bell with radial
canals and trailing filaments. Four schools of fish pass behind the
colony. The opaque pass records their depth and the whale’s silhouette.
The luminous pass tests that depth and adds the light from overlapping
bells, so one jellyfish can shine through another.

![A colony of luminous bells](docs/colony.jpg)

The body is a sweep of changing elliptical sections. Fins and flukes
follow the same traveling bend and roll. The animal enters as a dark
silhouette. Its underside gradually picks up the color of the water as
the camera closes in.

![The camera travels along the flank](docs/flank.jpg)

A moving caustic pattern reveals the eye, mottled skin and throat pleats.
Five populations of points draw marine snow, the pressure wave, defocused
particles and two layers of the counter-rotating wake. Their motion is a function of the frame number.
The final pass gathers light from a mip pyramid to suggest scattering.

![Twin luminous spirals behind the tail](docs/wake.jpg)

The music sets falling fifths over a low pedal. A bank of four delays
carries short clicks and downward glissandos across the stereo field.

## Build and play

On Ubuntu 24.04, start at the collection root.

```sh
cd Hadal
sudo apt-get install make binutils nasm libc6-dev libsdl2-2.0-0 libegl1 libgl1 libgl1-mesa-dri python3
make check
make run
```

Press any key to leave the looping 1280 × 720 window. Use
`SDL_AUDIODRIVER=dummy make run` for silent playback. The clock skips
late frames during playback. Offline export draws every frame.

The [NASM player](src/main.asm), [OpenGL host](src/gpu.asm) and
[synthesizer](src/score.asm) build on SERTÃO. The first device returned
by EGL must support OpenGL 4.5 core. See the [geometry](src/geometry.vert),
[shading](src/shade.frag), [finishing pass](src/finish.frag),
[musical arrangement](src/part.inc) and [effects](src/foley.inc).

## Capture and package

Install FFmpeg with libx264 for movies and zip for packaging.
Use `OUT` to choose a movie directory. The default is `dist/`.

```sh
make movie       # HADAL-720p60.mp4
make uhd         # HADAL-4K60.mp4 and HADAL-1080p60.mp4
make package     # dist/hadal-linux-x86_64.zip
build/hadal 1670 4k | ffmpeg -v error -f rawvideo -pix_fmt bgra -s 3840x2160 -i - -frames:v 1 still.png
build/hadal music > music.f32le
build/hadal audio > mix.f32le
```

Frames 0–3359 and `video` emit BGRA pixels, top row first. Omit
`4k` for 720p. UHD averages three shutter and subpixel samples per frame.
Both sound modes emit 48 kHz interleaved stereo floats.

[Collection](../README.md) · [Roadmap](../ROADMAP.md) · [MIT license](../LICENSE)
