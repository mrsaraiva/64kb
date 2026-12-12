# CARILLON

**A cathedral that plays its own score.** Follow a brass bead from the beak of a
stone bird into a clockwork belfry. Two more voices join it on the descent.
Stay for the last bell.

![Beads, bronze bells and revolving gears in front of a rose window](docs/nave.jpg)

48 seconds · 2,880 frames · 60 Hz · 48 kHz stereo · Linux x86-64

The reference build is **42,776 bytes** including the NASM player, synthesizer,
score, all GLSL sources and ELF metadata. The Ubuntu 24.04 build measured 46,872 bytes with GNU ld 2.42. The same executable plays live,
renders individual frames and exports native 4K. No models, textures, fonts,
audio samples or other asset files are loaded.

## Build and play

Enter `Carillon/` from the repository root. Install GNU Make, binutils, NASM,
glibc development files, SDL2, libGL and libEGL. On Ubuntu 24.04:

```sh
sudo apt-get install make binutils nasm libc6-dev libsdl2-2.0-0 libegl1 libgl1 libgl1-mesa-dri python3
make
make check
make run
```

The renderer requests a desktop OpenGL 4.5 core context on the first device
enumerated by EGL. Use a matching GPU driver. Mesa software rendering can run
the checks on a machine without a GPU but may be too slow for playback.
The host uses baseline x86-64 instructions. It has no AVX-512 dependency.

The live player opens a 1280 × 720 SDL2 window, plays the synthesized score
and loops. Press any key to quit. Use `SDL_AUDIODRIVER=dummy make run` for
silent playback. The live clock skips frames if the machine falls behind.
Audio export needs no graphics context. Image and movie export need EGL
but no window system or audio device.

## The mechanism

![The first impact at four seconds](docs/strike.jpg)

The score doubles as the layout of the instrument. [score.asm](src/score.asm)
writes a 96-row table. The absolute value of each note gives the pitch.
Its sign picks the left or right side of the lane. The lead plays 60 notes,
the answer plays 28 and the bass plays 12. A separate low D closes the piece.

| Time | Event |
| --- | --- |
| 0–4 s | The bead leaves the bird and rattles down two brass rails. |
| 4–12 s | A single line introduces the subject in D minor. |
| 12–16 s | The answer enters a quarter second behind the grid. |
| 16–36 s | A third lane carries the bass. The camera crosses between the pipes. |
| 36–44 s | The voices thin out and the camera retreats from the tower. |
| 44–48 s | The pendulum swings, the final bell sounds and the overtones decay. |

At 60 fps each frame spans exactly 800 stereo sample pairs. The first
strike occurs at frame 240 and sample 192,000. Every strike excites nine
damped oscillators and a short noise transient. Four feedback delays give
the bells a room to ring in. The [camera and bead paths](src/camera.glsl)
use the same event table. Between contacts the beads follow authored
parabolas with bounded heights. There is no general collision solver.

[The host](src/gpu.asm) embeds the shaders at assembly time. It draws the
[surface list](src/surfaces.inc) twice, once for a 2048² shadow map and
once for the floating-point color buffer. [The vertex shader](src/geometry.vert)
turns grid indices into cast bells, gears, arches, organ pipes and particles.
[The material shader](src/shade.frag) computes engraved bronze, colored glass
and reflections from an analytic panorama. [The finishing pass](src/finish.frag)
integrates shafts of light through the shadow map, applies bloom and depth
of field, and draws the final lettering with distance functions. A UHD
frame combines three spatial and temporal samples.

## Capture

Install FFmpeg with libx264 and AAC for movies, or ZIP for packaging.
All renders use the same 48-second timeline.

| Command | Output |
| --- | --- |
| `make movie` | `dist/CARILLON-720p60.mp4` |
| `make uhd` | `dist/CARILLON-4K60.mp4` and a Lanczos downsample, `dist/CARILLON-1080p60.mp4` |
| `make package` | `dist/carillon-linux-x86_64.zip` with player, sources, screenshots and license |

Set `OUT` to change the movie output directory. Use the executable directly
for 32-bit floating-point stereo audio, raw BGRA video or a zero-based frame
index from 0 to 2879. Append `4k` for 3840 × 2160 image output.

```sh
build/carillon audio | ffplay -nodisp -autoexit -f f32le -ar 48000 -ac 2 -
build/carillon 240 4k | ffmpeg -f rawvideo -pix_fmt bgra -s 3840x2160 -i - -pix_fmt rgb24 -frames:v 1 build/strike.png
```

`make check` checks the size, invalid frame indices, score length and sample
range, the audible and visible onset of the first strike and a UHD title frame.

<details>
<summary>Final frame composition</summary>

![The tower suspended inside a giant bronze bell against the stars](docs/cover.jpg)

</details>

[64kb](../README.md) · [MIT license](../LICENSE)
