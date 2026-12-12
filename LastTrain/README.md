# LAST TRAIN

An empty carriage crosses a city in the rain. The train alongside carries
a different morning in its windows. When the tracks part, the night goes
with it.

![Rain on a carriage window at midnight](docs/midnight.jpg)

**42,800 bytes** · 60 seconds · x86-64 assembly and GLSL · Linux

The Fedora build includes the shaders, instruments, score and ELF headers.
The player generates all 3,600 frames and 2,880,000 stereo sample pairs.
The JPEGs here are captures for documentation. No external assets are loaded.

## The exchange

The window looks across five layers of a procedural city. The same
building seeds, tracks and overhead wires appear in daylight and at
night. A clock tower passes through the same district in both views.
Daylight adds branching tree canopies and removes the lit signs.

![A second train arrives](docs/passing.jpg)

From 20 seconds the other carriage reveals a second version of the city.
The fragment shader evaluates the alternate view inside each moving
window. Its offset settles as the trains match speeds. A pillar hides
the exchange at 44 seconds.

![Daylight through the passing windows](docs/daylight.jpg)

Three scales of moving drops distort the rendered view. Their motion
pauses during alignment. The ticket continues to tremble on the seat.
The focus shifts to the glass as the lights outside soften into disks.
The last drop holds a trace of the neon. The moving grips, route strip,
stitching and stamped ticket stay in the foreground.

![Trees outside the carriage](docs/morning.jpg)

The rhythm starts with paired rail impacts every half second. The bass
and plucked figures follow the same clock. Percussion falls away at
alignment and the harmony turns from minor to major as the pillar passes.

## Build and play

On Ubuntu 24.04, start at the collection root.

```sh
cd LastTrain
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
make movie       # LASTTRAIN-720p60.mp4
make uhd         # LASTTRAIN-4K60.mp4 and LASTTRAIN-1080p60.mp4
make package     # dist/lasttrain-linux-x86_64.zip
build/lasttrain 2180 4k | ffmpeg -v error -f rawvideo -pix_fmt bgra -s 3840x2160 -i - -frames:v 1 still.png
build/lasttrain music > music.f32le
build/lasttrain audio > mix.f32le
```

Frames 0–3599 and `video` emit BGRA pixels, top row first. Omit
`4k` for 720p. UHD averages three shutter and subpixel samples per frame.
Both sound modes emit 48 kHz interleaved stereo floats.

[Collection](../README.md) · [Roadmap](../ROADMAP.md) · [MIT license](../LICENSE)
