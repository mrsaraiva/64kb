# PALIMPSEST

**One river, one hillside, a thousand years.** An engraver draws a pale
line into a block of wood. A red sail crosses it. With each turn of the press
the settlement changes, but the river remembers where the town began.

![The ferry passes the chapel in the first print](docs/ferry.jpg)

64 seconds · 3,840 frames · 60 Hz · 48 kHz stereo · Linux x86-64

The reference executable occupies **46,872 bytes** on Fedora and **50,968
bytes** on Ubuntu 24.04. The file includes all shaders, letters, numerals,
sound synthesis, musical data and ELF metadata. The screenshots in this
directory are documentation. The player has no external art or sound assets.

## Build and play

From the collection root, enter the demo directory. The following commands
install the prerequisites on Ubuntu 24.04.

```sh
cd Palimpsest
sudo apt-get update
sudo apt-get install make binutils nasm libc6-dev libsdl2-2.0-0 libegl1 libgl1 libgl1-mesa-dri python3
make
make check
make run
```

Playback loops in a 1280 × 720 SDL2 window. Press any key to quit. Use
`SDL_AUDIODRIVER=dummy make run` for silent playback. The clock skips
frames when necessary to keep up with the music.

The [NASM player](src/main.asm) uses SDL2 for presentation and audio.
It [creates a headless OpenGL 4.5 core context](src/gpu.asm) on the first
device reported by EGL. Install a compatible graphics driver. Software Mesa
can render the test frames on a CPU, though playback can be slow. No AVX-512
instructions are required. The player and export code build on CARILLON.

## The print

The years on the cartouche run from 1000 to 2000. The city and its history
are fictional. A changing interval between dates gives more screen time to
the railway, flood and recovery.

| Time | Impression |
| --- | --- |
| 0–6 s | A channel opens in the grain. The first ink rolls over the block. |
| 6–16 s | A chapel, ferry and wharves anchor a small settlement. |
| 16–32 s | A bridge joins the banks. Walls, spires and chimneys rise. |
| 32–40 s | The steam train crosses a second viaduct. |
| 40–50 s | The percussion stops. Water overtops the banks and breaks the railway. |
| 50–56 s | Houses return on old foundations and the ferry reappears. |
| 56–64 s | The camera leaves the hillside for the first time. |

![The industrial city and its railway](docs/railway.jpg)

[Geometry](src/geometry.vert) comes from a fixed river curve, a height
field and 1,260 candidate lots. Each lot has a stable seed. The shader
uses the parcel's position and elevation to determine construction,
replacement and flood damage. The water surface rises through the terrain
and falls again. Surface ripples and displaced ink suggest current without
requiring a fluid simulation or stored frames.

[The shading pass](src/shade.frag) writes coverage for indigo, vermilion
and ochre. Surface coordinates keep the hatching attached to the buildings.
A shadow map darkens cuts away from the sun. [Paper and ink](src/paper.glsl)
add depth contours, grain, pressure and small shifts between the plates.
[Lettering](src/lettering.glsl) is made of line segments and arcs.

The [assembly score](src/score.asm) fits 32 bars into 64 seconds. The
opening scrape gives way to a two-second press cycle and a picked melody.
A bell and steam whistle share the same partial ratios with different
attacks and decays. During the flood, low strings and filtered noise take
over. Four delay lines supply the echoes.

## Export

Install FFmpeg with libx264 and AAC support for video and ZIP for packaging.
The renderer draws every frame in order without opening a window. The UHD
path combines three spatial and temporal samples per frame.

| Command | Files under `dist/` |
| --- | --- |
| `make movie` | `PALIMPSEST-720p60.mp4` |
| `make uhd` | `PALIMPSEST-4K60.mp4` and a Lanczos downsample, `PALIMPSEST-1080p60.mp4` |
| `make package` | `palimpsest-linux-x86_64.zip` with executable, source, documentation and license |

Set `OUT` to choose another movie output directory. For a single frame,
pass a zero-based index from 0 to 3839. Use `video` for the full BGRA
stream or `audio` for stereo floating-point PCM. Append `4k` for UHD frames.

```sh
build/palimpsest 2191 4k | ffmpeg -f rawvideo -pix_fmt bgra -s 3840x2160 -i - -pix_fmt rgb24 -frames:v 1 build/railway.png
build/palimpsest audio | ffplay -nodisp -autoexit -f f32le -ar 48000 -ac 2 -
```

<details>
<summary>Final composition</summary>

![The printed city in an engraved palm, with the river continuing down the wrist](docs/title.jpg)

</details>

[64kb](../README.md) · [MIT license](../LICENSE)
