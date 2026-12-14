# SERTÃO

*Há beleza mesmo onde a água é pouca.*

The sun goes down over a nearly dry açude. A light comes on in the house.
Outside, a mandacaru is about to flower.

![A sunset reflected between the exposed banks of the reservoir](docs/sunset.jpg)

80 seconds · 4,800 frames · 60 fps · 48 kHz stereo · Linux x86-64

**59,176 bytes** on both Fedora and Ubuntu 24.04. The
stripped ELF includes the player, GLSL shaders, score, synthesizer and
hand-drawn lettering. Everything in the film comes from code. The JPEGs
here are stills from the 4K renderer and the player never reads them.

## Build and play

Building requires GNU Make 4.3 or later and Python 3. On Ubuntu 24.04,
start at the collection root.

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
| 00–09 s | Nine birds cross the last light over the reservoir. |
| 09–19 s | From the wire fence to the closed bud. |
| 19–31 s | A lamp beneath the clay tiles. |
| 31–45 s | Stars wheel behind the thorn trees. |
| 45–57 s | Three whorls of white petals open. |
| 57–65 s | A hawkmoth hovers at the stamens. |
| 65–74 s | The moth leaves and the house falls dark. |
| 74–80 s | First light on the same stones. |

![The lamp shining through the shutters of a casa de taipa](docs/farm.jpg)

The farmhouse uses *taipa de mão*, a timber frame with a lattice of
sticks packed with earth. A [photograph of a house in Acopiara by Rafael
de Abreu e Souza, figure 2](https://periodicos.ufmg.br/index.php/vestigios/article/download/11817/8554#page=11)
guided the low eaves, curved tiles and traces of whitewash.
[Diário do Nordeste](https://diariodonordeste.verdesmares.com.br/regiao/casas-de-taipa-formam-arquitetura-do-sertao-1.207822)
documents the technique in Quixadá. The shader builds the rods and
the earthen surface separately so the lattice shows through in patches.
The blue-green shutters and door are an artistic choice. Streaks follow
the wall vertically, while the eaves, frames and foot of the wall darken
the plaster. The curtains move in the breeze. The shader traces a line
from the yard toward the lamp. Where it crosses the window plane, the
bars, opening and curtain edges determine how much light gets through.

[Geometry](src/geometry.vert) uses a [shared elevation function](src/common.glsl)
for the bed, banks and surrounding hills. Instanced grids form the domes,
roof tiles, branching scrub, bent wire, ribbed cactus arms and spine
clusters. Smaller branches sprout along their parent's curve and sway
with it. Macambira leaves curl back toward the soil as they age. The
footpath uses one distance function to place both the bare earth and the
plants along its edges.

The opening camera move reverses at dawn. The water stays at
the same elevation throughout.

![The Milky Way over the fence](docs/stars.jpg)

The sun and moon follow interpolated direction keys calculated for
October 4–5, 2026 near 4.97° S, 39.02° W. The sky is an artistic time-lapse.
The [fragment shader](src/shade.frag) rotates seeded stars and a band of
dust around the celestial axis. Six samples through a cloud layer approximate
the changing light at dusk. Fourteen shadow samples along each sunward
ray estimate how much light reaches suspended dust.

Five travelling waves and three expanding ripples perturb the reservoir
normal. Reflected rays sample nearby banks in the light map and fall back
to the terrain height field beyond its bounds. Distant hills still use an
approximate horizon.

![A hawkmoth feeding at the open mandacaru flower](docs/flower.jpg)

The close-up switches to local coordinates for 54 petals and 183 stamens.
The same depth pass casts shadows from the moth, wings and antennae.
As the moth feeds, some pollen sticks to its head and some drifts away.

## Granite and mandacaru

The eighteen stones closest to the water start as radial surfaces cut
by ten planes with worn edges. A pair of larger grids gives the two
main granite domes their own silhouettes, with grooves running down
their faces. The [material pass](src/matter.frag) runs once at startup.
It generates a tileable 2048 × 2048 texture with height, mineral cells,
grain and flakes. The shader blends three projections of these fields
over the rock. Mipmaps soften the grain as the camera pulls away.

The mandacaru grows along six curved ribs. The stem and the clusters of
spines share a coordinate system so the woolly areoles follow the ridges
around each bend. The green skin has a broad waxy highlight and a hint of
transmitted light at grazing angles. Both are shading approximations.

The [packer](scripts/pack.py) strips line comments and indentation, then
compresses all shader stages together. The 47,713 bytes of GLSL occupy
28,539 bytes in the ELF. At startup a small assembly decoder expands
the stream in writable memory before OpenGL compiles the shaders.
No texture files or runtime compression libraries are required.

## Light beyond the frame

After the shadow pass, the [renderer](src/gpu.asm) draws the scene into
a 1024 × 1024 HDR texture from an oblique angle. Each texel records
surface colour under direct and ambient light, plus height along the
viewing axis. The main pass samples this field in 32 directions and
distances to estimate diffuse light arriving from nearby surfaces.
A midpoint height check reduces leakage through ridges and roof tiles.

The field covers 44 metres across the landscape or 6 metres in the
flower close-up. A single projection misses hidden layers, and the
midpoint check can miss thin occluders. The three UHD shutter samples
share the same field. It is rebuilt for every frame, including when
exporting a single still.

The [finishing pass](src/finish.frag) estimates contact shading from pairs
of nearby depth samples. It filters the HDR image for defocus,
bloom and grain, then adds the [title](src/lettering.glsl). UHD capture
averages three samples per frame at different times and pixel offsets.

## Chão de Espera

The [score](src/part.inc) runs for 31 bars of 4/4 at 93 BPM. Its 1,132
events fit exactly into 80 seconds. The player computes each boundary as
`floor(t * 240000 / 31)` samples before adding small timing offsets.
The guitar repeats a two-beat figure with a moving inner voice. The
arrangement grew out of the [listening study](../lab/music/).

| Time | Listen for |
| --- | --- |
| 0:00 | A metallic fingerpicked pattern over an open D |
| 0:06 | Bass, cattle bell and a drum kit crossing the guitar accents |
| 0:15 | Staggered brass entrances building to E against F |
| 0:28 | A sudden cut back to the opening guitar |
| 0:32 | The strings in octaves, with room for a drum response at 0:41 |
| 0:45 | The return of the melody and the rise to E flat over D |
| 0:57 | Toms and hand drums take the foreground |
| 1:04 | A flute pickup followed by the returning strings and brass |
| 1:16 | The band keeps playing through the four-second fade |

The [bow model](src/bow.inc) splits each string into two delay lines at
the point where the hair meets it. A nonlinear friction curve models
sticking and slipping. Four players share the melody, two an octave
lower. Each has its own timing, tuning, vibrato, bow position and stereo
placement. Both channels pass through eight body resonances. Supporting
chords use detuned partials.

The [synthesizer](src/score.asm) adds a short burst of finger noise to
each plucked string. The guitar and bass share a bank of eight wood
resonances. The bell uses inharmonic modes, the snare combines noise
and pitched modes, and the hi-hat uses differentiated noise. Upper brass
harmonics grow faster than the fundamentals during each swell.
All instruments are procedural approximations. No samples are embedded.
The music-only export omits the environmental sounds.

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
build/sertao audio > score.f32le     # full mix, interleaved stereo
build/sertao music | ffmpeg -f f32le -ar 48000 -ac 2 -i - -c:a pcm_s24le Chao-de-Espera.wav
```

[Collection](../README.md) · [Roadmap](../ROADMAP.md) · [MIT license](../LICENSE)
