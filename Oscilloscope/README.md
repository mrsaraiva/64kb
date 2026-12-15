# 24 · Oscilloscope

![Morphing phase-locked Lissajous figure on P31 phosphor green](docs/lissajous.png)

**42,720 bytes** on the reference build · 64 seconds · 60 fps · Linux x86-64

A 64 KiB demoscene celebration of pure **XY Vector / Oscilloscope Music**
inspired by the Vectrex and Tektronix CRT phosphor monitors. Every single
element on screen is drawn exclusively from glowing electron-beam vector line
segments, parametric Lissajous and harmonograph curves, 3D wireframe
projections with depth cueing, and Hershey/Vectrex stroke-vector typography at
native **320 × 240** (4:3 XY scope grid) resolution.

## Build and play

Run `make` followed by `make run` in this directory. Playback loops in a
1280 × 720 window. **C** switches between Pixel Perfect and curved Phosphor
CRT. Press any other key to quit.

Build with NASM, GNU Make, GNU ld and glibc. The player needs SDL2 and an EGL
device supporting OpenGL 4.5. On Ubuntu install `nasm make binutils libc6-dev
libsdl2-2.0-0 libegl1 libgl1` and a graphics driver.

![3D wireframe Vectrex starfighter banking through a receding vector trench](docs/wireframe.png)

## Pure XY Vector & Phosphor Discipline

[The renderer](src/shade.frag) draws directly into **320 × 240** pixels with
zero filled polygons and zero bitmap sprites. Electron-beam energy accumulates
additively per phosphor channel (**P31 green** and **Tektronix P3 amber**),
producing luminous beam halos and crisp white-hot cores wherever vector lines
intersect or the beam slows down at Lissajous dwell nodes. In `crt` mode,
[the CRT pass](src/finish.frag) adds curved oscilloscope glass, subtle etched
graticule divisions, continuous monochrome phosphor bloom, and long-persistence
afterimage trails.

| Time | Act | Signature XY Vector Effects |
| --- | --- | --- |
| 00:00 | Calibration & Lissajous | Center beam wake, etched graticule sweep, morphing `1:1 → 3:2 → 5:4 → 7:5` Lissajous curves with dwell nodes, live CH1/CH2 mini-traces |
| 00:16 | Vector Trench & Starfighter | Receding 3D wireframe octagonal trench, depth-cued Vectrex starfighter with twin laser bolts, tumbling wireframe asteroid octahedra |
| 00:32 | Amber Harmonograph & Torus | Tektronix P3 amber shift, rotating 3D wireframe torus, concentric damped harmonograph rings, live `X:CH1 Y:CH2 PHASE:90` vector HUD |
| 00:48 | Dual-Trace Symphony | P31 green + P3 amber dual-beam finale: breathing geodesic icosahedron, inner amber octahedron, orbital waveform rings, collapse to single dot |

![Tektronix P3 amber rotating wireframe torus and harmonograph rings](docs/torus.png)

## XY-Synced Oscilloscope Synth

[The score](src/song.inc) spans 32 bars at 120 bpm (64.0 seconds exact, 8 bars
per act). The [NASM synthesizer](src/score.asm) generates true quadrature
harmonic XY pads (left = `sin(p)`, right = `sin(3/2·p + π/2)`), warm analog
sub-bass, symmetric triangle-wave arpeggios, soft-FM analog lead with stereo
ping-pong echo, 5:1 crystal harmonic pings, pitch-drop analog kick, and crisp
electronic percussion. The `music` export omits the calibration and
act-transition sweep FX.

![Dual-trace P31 green and P3 amber geodesic symphony finale](docs/symphony.png)

## Export and verification

| Command | Result |
| --- | --- |
| `make check` | Python 3 checks binary size ≤ 65,536 bytes, stereo bounds, near-zero DC, clean tail, P31/P3 phosphor fidelity, scene diversity, pure-black fades, 3×/9× integer scaling and CRT output. |
| `make package` | Zip the player, source, docs and MIT license in `dist/oscilloscope-linux-x86_64.zip`. |
| `make movie` | 720p60 preview |
| `make uhd` | Pixel Perfect and CRT editions at 4K60 |

Supply a frame number from `0` to `3839` or `video` for every frame. The
optional second argument selects `4k` or `crt`. Output is top-down BGRA. Both
`audio` and `music` write 48 kHz interleaved float32 little-endian stereo.

```sh
build/oscilloscope 660 4k | ffmpeg -f rawvideo -pix_fmt bgra -s 3840x2160 -i - -frames:v 1 lissajous.png
build/oscilloscope music | ffmpeg -f f32le -ar 48000 -ac 2 -i - -c:a pcm_s24le Oscilloscope-XY.wav
```

[Series plans](../ROADMAP.md) · [Collection](../README.md) · [MIT license](../LICENSE)
