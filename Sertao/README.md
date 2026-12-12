# SERTÃO

*Há beleza mesmo onde a água é pouca.*

The sun goes down over a nearly dry açude. A light comes on in the house.
Outside, a mandacaru is about to flower.

![A sunset reflected between the exposed banks of the reservoir](docs/sunset.jpg)

80 seconds · 4,800 frames · 60 fps · 48 kHz stereo · Linux x86-64

**46,864 bytes** on Fedora and **50,960 bytes** on Ubuntu 24.04. The
stripped ELF includes the player, GLSL shaders, score, synthesizer and
hand-drawn lettering. Everything in the film comes from code. The JPEGs
here are stills from the 4K renderer and the player never reads them.

## Build and play

On Ubuntu 24.04, start at the collection root.

```sh
cd Sertao
sudo apt-get update
sudo apt-get install make nasm binutils libc6-dev libsdl2-2.0-0 libegl1 libgl1 libgl1-mesa-dri python3
make check
make run
```

The [player](src/main.asm) loops in a 1280 × 720 SDL2 window. Press any
key to leave. For silent playback use `SDL_AUDIODRIVER=dummy make run`.
The player skips frames to follow the clock on slower machines.

The [renderer](src/gpu.asm) needs OpenGL 4.5 core on the first device
returned by EGL. Frame and movie export work without a desktop. Software
Mesa is useful for tests. Use a GPU for playback and 4K capture.

## A night near Quixadá

The farm is invented. The rock domes, thorn scrub and mandacaru draw on
the Sertão Central of Ceará, Brazil. The [production plan](PLAN.md)
records the landscape and botanical references, shot list and byte budget.

| Time | Shot |
| --- | --- |
| 00–09 s | The last reflection between the banks. |
| 09–19 s | From the wire fence to the closed bud. |
| 19–31 s | A lamp beneath the clay tiles. |
| 31–45 s | Stars wheel behind the thorn trees. |
| 45–57 s | Three whorls of white petals open. |
| 57–65 s | A hawkmoth hovers at the stamens. |
| 65–74 s | The moth leaves and the house falls dark. |
| 74–80 s | First light on the same stones. |

![The house at blue hour](docs/farm.jpg)

[Geometry](src/geometry.vert) starts from a single elevation function
for the bed, banks and surrounding hills. Instanced grids form the domes,
roof tiles, branching scrub, bent wire, ribbed cactus arms and spine
clusters. The opening camera move reverses at dawn. The water stays at
the same elevation throughout.

![The Milky Way over the fence](docs/stars.jpg)

The sun and moon follow interpolated direction keys calculated for
October 4–5, 2026 near 4.97° S, 39.02° W. The sky is an artistic time-lapse.
The [fragment shader](src/shade.frag) rotates seeded stars and a band of
dust around the celestial axis. The reservoir samples that sky through
a rippled surface, with an approximate horizon for the reflected hills.

![A hawkmoth feeding at the open mandacaru flower](docs/flower.jpg)

The close-up switches to local coordinates for 54 petals and 183 stamens.
The same depth pass casts shadows from the moth, wings and antennae.
The [finishing pass](src/finish.frag) filters the HDR image for defocus,
bloom and grain, then adds the [title](src/lettering.glsl). UHD capture
averages three samples per frame at different times and pixel offsets.

The [score](src/score.asm) pairs slightly detuned delay lines for each
plucked note. Bell partials, filtered wind, crickets, wing beats and bird
calls share a four-delay stereo mix. Listen for the opening phrase returning
just after the moth leaves.

![The waterline at dawn](docs/dawn.jpg)

## Export

Install FFmpeg with libx264 for video and zip for packaging.

```sh
make movie       # dist/SERTAO-720p60.mp4
make uhd         # dist/SERTAO-4K60.mp4 and dist/SERTAO-1080p60.mp4
make package     # dist/sertao-linux-x86_64.zip
```

Set `OUT` to change the movie directory. The 1080p film is downsampled
from the 4K render. For direct access, the executable writes raw bytes to
standard output. Pixel order is BGRA, top row first.

```sh
build/sertao 3633 4k | ffmpeg -v error -f rawvideo -pix_fmt bgra -s 3840x2160 -i - -frames:v 1 moth.png
build/sertao 165 > sunset.bgra       # one 1280 × 720 frame, index 0–4799
build/sertao video | ffplay -f rawvideo -pixel_format bgra -video_size 1280x720 -framerate 60 -
build/sertao audio > score.f32le     # interleaved stereo
```

[Collection](../README.md) · [Roadmap](../ROADMAP.md) · [MIT license](../LICENSE)
