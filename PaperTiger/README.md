# PAPER TIGER

Three strokes of ink rise from a square sheet. A tiger runs across the
creases, leaps toward the camera and settles back into a print.

![An articulated tiger running over folded paper](docs/stride.jpg)

**38,704 bytes** · 40 seconds · x86-64 assembly and GLSL · Linux

The Fedora build includes the shaders, instruments, score and ELF headers.
The player generates all 2,400 frames and 1,920,000 stereo sample pairs.
The JPEGs here are captures for documentation. No external assets are loaded.

## The performance

This is paper puppetry. Overlapping cutouts separate and reassemble
around the leap. Each piece follows its own path.

![The brush crosses the sheet](docs/ink.jpg)

For ten seconds the camera lowers from a nearly overhead view. The
sheet folds and the silhouette separates into angular shells. The head
pieces travel as one group and the legs follow four offset phases.

![The layers rise into the air](docs/fold.jpg)

The ground scrolls one ridge per stride. A directional depth map casts
the shadows of the legs, tail and airborne scraps across the paper.
Cut bamboo, folded hills and five moving layers of ink wash frame the
run. The paws follow the ridges and gold flecks rise at each stride.
The camera turns toward the face as the tiger leaps. In the last ten
seconds the layers flatten and leave a striped ink impression.

![The tiger turns toward the camera](docs/leap.jpg)

A pentatonic plucked figure uses ten eighth-second ticks per stride.
Short filtered noise bursts mark the brush, creases and footfalls.
Bowed chords enter as the tiger turns.

## Build and play

On Ubuntu 24.04, start at the collection root.

```sh
cd PaperTiger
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
make movie       # PAPERTIGER-720p60.mp4
make uhd         # PAPERTIGER-4K60.mp4 and PAPERTIGER-1080p60.mp4
make package     # dist/papertiger-linux-x86_64.zip
build/papertiger 958 4k | ffmpeg -v error -f rawvideo -pix_fmt bgra -s 3840x2160 -i - -frames:v 1 still.png
build/papertiger music > music.f32le
build/papertiger audio > mix.f32le
```

Frames 0–2399 and `video` emit BGRA pixels, top row first. Omit
`4k` for 720p. UHD averages three shutter and subpixel samples per frame.
Both sound modes emit 48 kHz interleaved stereo floats.

[Collection](../README.md) · [Roadmap](../ROADMAP.md) · [MIT license](../LICENSE)
