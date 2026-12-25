# 38 · TEFRA

*A fissure opens in the tundra. The light comes from below.*

A basaltic fissure eruption between nautical night and blue hour. The ground
splits, a curtain of fire climbs above the snow, and its own ash hangs over it,
lit from underneath. By morning the lava has set into the shape of a word.

**Production plan** · 68 seconds · 4,080 frames at 60 fps · stereo at 48 kHz
· one Linux x86-64 executable and two standalone HTML files, each at most
65,536 bytes

*Tefra* is the Portuguese spelling of tephra, the material a volcano throws
into the air. The number 38 leaves [Season 3](../ROADMAP.md#season-3--animes--cartoons)
(31–37) as planned.

## One idea

Every other outdoor film in the collection is lit from the sky. In TEFRA the
ground is the lamp. One function describes the temperature of the lava at any
place and time. It draws the lava, lights the snow, basalt, steam and ash, and
drives the sound. If the picture looks wrong with the sky switched off, the
lighting is wrong.

The place is invented. The [Fagradalsfjall eruption](https://en.vedur.is/volcanoes/fagradalsfjall-eruption/)
guides its scale: low fountains, a dark snow-patched plain and lava that a
person could walk beside. No photographs, scans or recordings ship with it.

## Rules and budget

| Rule | Requirement |
| --- | --- |
| Native | NASM and `ld` only. No `.c` or `.h` in `src/`. Links SDL2, EGL, GL and libc. No libm. |
| Linker | `-s -z noexecstack -z noseparate-code -z norelro -z nosectionheader --hash-style=gnu`, non-PIE |
| Shaders | Packed by [`site/kit/`](../site/kit/README.md): `python3 site/kit/sync.py TEFRA`, then `tools/kit/pack.py --shorten` |
| Web | `TEFRA.html` (WebGL 2) and `TEFRA.webgpu.html` (WebGPU), both packed with `gzip_page()` |
| Offline | No external files, URLs or network calls. Both pages open from `file://`. |
| Seek | A frame depends only on its number and resolution. No pass reads a previous frame. |
| Gate | `python3 site/judge.py --demo TEFRA --verify-web` passes |

| File | Target | Hard limit |
| --- | ---: | ---: |
| `build/tefra` | 51,200 | 65,536 |
| `TEFRA.html` | 40,960 | 65,536 |
| `TEFRA.webgpu.html` | 49,152 | 65,536 |

Thermocline sets the baseline: 27,728 bytes in total, of which 10,787 are
packed shaders. Its host, audio, GL code, tables and decoder take the other
16,941.

| Native allocation | KiB |
| --- | ---: |
| ELF, imports, SDL2, EGL, CLI, export and CM decoder | 6 |
| GL loader, targets and seven draw stages | 8 |
| Score, foley and reverb | 8 |
| Events, camera, exposure and scene tables | 2 |
| Packed shaders (about 100 KiB of source) | 18 |
| **Estimate** | **42** |
| **Room for the picture** | **8** |
| **Target** | **50** |

These are estimates. Record the measured size after every pass.

### What "identical" means

* **Same machine, same resolution:** every frame is byte-identical, in any
  order and across runs. `make check` proves it.
* **720p, 1080p and 4K:** the same composition and timing, but different
  pixels. Express every radius, line width and blur as a fraction of image
  height. A 4K frame reduced to 720p must stay within a mean error of 2/255.
* **Different GPUs or APIs:** visually equal. Drivers round differently, so
  hashes are only compared on one machine.
* **Audio:** the native and WebAssembly soundtracks are byte-identical.

Use an integer PCG hash everywhere. It gives the same bits in GLSL, WGSL, NASM
and C. Do not use `fract(sin(x))`, whose result depends on the GPU.

```glsl
uint pcg(uint v){v=v*747796405u+2891336453u;v=((v>>((v>>28u)+4u))^v)*277803737u;return(v>>22u)^v;}
float rnd(uint v){return float(pcg(v)>>8u)*5.9604645e-8;}   // exact in float32
```

## Film

The tempo is 60 BPM, so a beat is 60 frames and a bar is 240. Every act starts
on a bar line. Units are metres, with y up. The fissure follows z, from -90 to
90, around `c(z) = 5 sin(z/37) + 2 sin(z/13 + 1)`. The camera is mostly on its
west side, facing the dawn.

| Act | Seconds | Frames | Event |
| --- | --- | --- | --- |
| I · Cold ground | 0–12 | 0–719 | Snow, silence and a line that should not glow |
| II · Curtain of fire | 12–32 | 720–1919 | The plain unzips. Fountains rise and lava fills the channel. |
| III · Under its own light | 32–52 | 1920–3119 | The ash becomes a ceiling, lit from below |
| IV · Basalt | 52–68 | 3120–4079 | The fountains fail. Dawn. Lava sets into **TEFRA**. |

### Shots

Each row gives the start and end of the shot. FOV is vertical. Interpolate
position, target and FOV with one quintic smoothstep per shot. Keep the camera
at least 0.6 m above the terrain function. *Domain* is the side of the ground
square covered by the lava field. Its centre is the origin, except in shot 2
(0.5, 8) and shot 9 (-85, 0).

| # | Frames | Position | Target | FOV | Roll | Domain | Picture |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 0–419 | (-26, 1.4, 38) → (-22, 1.3, 33) | (0, 0.5, 6) → (0, 0.4, 8) | 38° | 0° | 128 m | Blue-black snowfield. Steam lifts at 3 s. A hairline glows from 4 s. |
| 2 | 420–719 | (-1.9, 0.9, 9.5) → (-1.2, 0.7, 8.6) | (0.6, 0, 8) → (0.9, -0.1, 7.6) | 30° | 0° | 16 m | Macro. Snow slumps into the crack as it warms from 850 to 1150 K. |
| 3 | 720–1199 | (-20, 5, 34) → (-46, 17, 58) | (0, 1, 10) → (2, 12, -20) | 48° → 54° | 0° → 1.5° | 256 m | Rupture. The front runs both ways as the camera backs off. |
| 4 | 1200–1559 | (-27, 2.2, 15) → (-25, 2.4, 9) | (0, 4, 2) → (0, 5, 0) | 32° | 0° | 128 m | Long lens at the base of a fountain. Viscous sheets and falling clots. |
| 5 | 1560–1919 | (-9, 3.2, 62) → (-7, 2.4, 30) | (1, 0, 34) → (2, 0.5, 2) | 46° | -2° → 1° | 256 m | Low flight up the channel over drifting crust plates. |
| 6 | 1920–2399 | (-88, 9, 18) → (-80, 15, 84) | (4, 32, 0) → (6, 42, -10) | 52° | 0° | 256 m | Wide orbit. The plume closes over the frame. |
| 7 | 2400–3119 | (-65, 3.4, 116) → (-59, 3.0, 108) | (12, 48, -20) → (12, 50, -20) | 54° | 0° | 256 m | **Money shot.** Almost still. Frame 2640 is the peak. |
| 8 | 3120–3479 | (-50, 7, 70) → (-34, 40, 40) | (2, 12, 0) → (0, 0, 4) | 50° → 44° | 0° | 256 m | Fountains sink. Rise over a cooling field under a pale east. |
| 9 | 3480–4079 | (-85, 62, 58) → (-85, 58, 52) | (-85, 0, 2) → (-85, 0, 2) | 40° | 0° | 128 m | High view of the snow. Five channels spell **TEFRA**, glow, then set. |

These poses are starting points for lookdev. Projecting frame 2640 with them
puts the fissure base 63% of the way from the centre to the bottom edge, the
tallest fountain a quarter of the way to the top, and the plume out through
the top edge.

Frames 0 and 4079 are pure black. Fade in over 0–0.8 s and out over 66.5–67.9 s.

### Money shot and thumbnail

Frame **2640** (44.0 s) at 3840 × 2160. Event 11 starts at 43.2 s and all
fountains peak exactly on this frame. From bottom to top, the frame needs:

1. wet snow and black basalt in the foreground, with warm light only on faces
   turned toward the fissure;
2. the curtain of fire on a diagonal, white-yellow at the vents and deep red
   where clots fall;
3. white steam at the snow line, clearly brighter than the ash above it;
4. an ash ceiling whose folds are orange underneath and nearly black on top;
5. a strip of blue dawn between plume and horizon.

At 320 × 180 the frame must still read as fire below, cloud above. This is the
`hero`, `thumb` and `cover` frame.

### Exposure

Lava at 1,450 K emits about 4,450 cd/m² and crust at 850 K about 0.044. That
is a range of 10⁵. A fixed exposure would lose one end, so use a curve on
physical EV (ISO 100). Mid-grey is `L = 0.125 * 2^EV`, and every pass writes
radiance already multiplied by `0.18 / L`. Values then stay small enough for
half floats.

Interpolate linearly inside a shot and jump only on a cut. No ramp exceeds
1.5 EV per second. The curve is part of the film. It never reads the image.

| Shot | EV keys (second: EV) |
| --- | --- |
| 1 | 0: -2.5 · 7: -1.0 |
| 2 | 7: 0.0 · 12: 6.0 |
| 3 | 12: 6.0 · 15: 10.5 · 20: 10.5 |
| 4 | 20: 11.5 · 26: 11.5 |
| 5 | 26: 9.5 · 32: 9.5 |
| 6 | 32: 10.0 · 40: 10.0 |
| 7 | 40: 10.0 · **44: 9.75** · 52: 9.5 |
| 8 | 52: 9.0 · 58: 6.5 |
| 9 | 58: 6.0 · 62: 4.5 · 68: 4.5 |

The hottest lava sits 5.4 stops above mid-grey in the money shot. AgX holds
6.5 stops, so the vents roll off instead of clipping.

### Palette

These values come from the black-body curve and the AgX transform in this
plan. They are not picked by hand.

| Temperature | cd/m² | Money shot, EV 9.75 | Dawn, EV 4.5 |
| ---: | ---: | --- | --- |
| 850 K | 0.044 | `#010000` | `#200101` |
| 1,000 K | 2.7 | `#2a0302` | `#cd4431` |
| 1,100 K | 23 | `#821c0d` | `#ffad8a` |
| 1,200 K | 140 | `#d36038` | `#ffedd5` |
| 1,300 K | 651 | `#fbad78` | white |
| 1,450 K | 4,450 | `#ffefcc` | white |

Snow, ash and sky supply every cool colour. Ash is neutral grey (albedo 0.35),
fresh basalt is almost black (0.05) and snow is 0.8. Compress the dawn: the
sun goes from -10° at 0 s to -5.5° at 44 s and -4° at 68 s.

### Title

The title is lava in the ground, not an overlay. Five glyphs, each 14 m tall,
are channels cut in the snow, 84 m across in total. They lie 85 m west of the
fissure, beyond the reach of its flows. They fill from 54 s, unseen until the cut at 58 s.
Glyph edges cool first.

```text
T(t) = (1250^-3 + 8.1e-11 (t - 54))^(-1/3)      1,062 K at 58 s
                                                  1,001 K at 60 s
                                                    877 K at 66 s
```

At blue hour the snow is close to the brightness of rock at 1,000 K. The word
burns against the snow at 58 s, matches its brightness near 60 s, and ends as
raised black basalt. It must stay legible in greyscale from 61 s to 66 s.

### Photosensitivity

Fountain bursts are large, red and bright. Hold each one to a rise of at least
0.8 s and start no two within 1.5 s. There is no strobing, no lightning and no
white frame. In Milestone 2, measure general and red flashes over the finished
film against the [WCAG three-flash threshold](https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html).
If any second fails, soften the burst. Add `"warning": "Bright eruption bursts"`
to the catalog if the film passes with less than a factor of two to spare.

## Shared functions

`shaders/common.glsl` holds the scene. All passes include it, so the picture,
the lighting and the particles cannot disagree.

### Fissure

The rupture starts at z = 0 at 12 s and runs outward. Seven offset segments
make it a broken line instead of a clean cut.

```text
front(t) = 90 (1 - exp(-(t - 12) / 2.2))
open(z,t) = smoothstep(0, 6, front(t) - |z|)
w(z,t)    = (0.03 crack(t) + 2.4 open(z,t) close(t)) (0.7 + 0.3 n(z/9))    half-width, m
reach(z,t)= 3.1 open sqrt(max(t - t_open(z), 0))                            flow front, m
```

`crack(t)` rises from 4 to 8.5 s. `close(t)` falls from 1 to 0.25 over
52–57.5 s.

### Fountains

Vents sit at z = -72, -48, -24, 0, 24, 48 and 72. Their base heights are 14,
22, 34, 45, 38, 24 and 16 m.

```text
H_i(t) = E(t) H0_i (0.78 + 0.22 n_i(0.9 t)) + sum_e A_e w_e(i) G(t - t_e)
G(x)   = smootherstep(0, 0.8, x) for x < 0.8, then exp(-(x - 0.8) / 1.6)
v0     = sqrt(2 g H)          29.7 m/s and 6.1 s of flight for 45 m
r(y)   = r0 (1 - y/H)^(-1/4)  constant flux, capped at 2.5 r0
tau(y) = (v0 - sqrt(v0^2 - 2 g y)) / g
```

Sample the fountain noise at `(x / r, tau(y) - t)`. Detail then slows down as
it climbs, as real spatter does, and the noise never needs a reset. `E(t)`
rises over 12–15 s and falls over 52–57.5 s.

### Cooling

A hot surface that only radiates cools as `dT/dt = -k T^4`. That has a closed
form, so any frame can be evaluated directly:

```text
T(age) = (T0^-3 + 3 k age)^(-1/3)
crust     3k = 5.6e-11   1,450 K → 1,180 K at 5 s, 1,000 K at 12 s, 852 K at 23 s
3 cm clot                1,450 K → 1,373 K at 6 s
1 cm clot                1,450 K → 1,256 K at 6 s
```

### Events

`src/events.inc` is the only copy. NASM includes it. `tools/events.py`
generates the GLSL constants at build time, and `web/web.py` generates the C
table for the synth. Nothing generated is committed.

| # | Time | Frame | Type | Vent | Extra height |
| ---: | ---: | ---: | --- | ---: | ---: |
| 0 | 4.0 | 240 | Hairline crack | 3 | – |
| 1 | 8.5 | 510 | Snow slump and steam | 3 | – |
| 2 | 12.0 | 720 | **Rupture** | all | 10 |
| 3 | 16.0 | 960 | Burst | 4 | 9 |
| 4 | 21.0 | 1260 | Burst | 3 | 8 |
| 5 | 24.0 | 1440 | Clot fall | 3 | 6 |
| 6 | 28.0 | 1680 | Crust plate splits | – | – |
| 7 | 30.0 | 1800 | Crust plate overturns | – | – |
| 8 | 32.0 | 1920 | Burst | 2 | 9 |
| 9 | 36.0 | 2160 | Burst | 4 | 11 |
| 10 | 40.0 | 2400 | Steam blast | 5 | 5 |
| 11 | 43.2 | 2592 | **Peak**, at full height on frame 2640 | all | 14 |
| 12 | 48.0 | 2880 | Burst | 3 | 9 |
| 13 | 52.0 | 3120 | Last collapse | all | – |
| 14 | 58.0 | 3480 | Title hiss | – | – |
| 15 | 61.0 | 3660 | Basalt cracks as it sets | – | – |

## Rendering

The main path uses fragment passes only, in all three APIs. The same GLSL body
builds for OpenGL 4.5 and WebGL 2, and Naga translates it to WGSL. One body
costs fewer bytes and removes a source of mismatch. Compute is allowed only to
bake the noise in WebGPU, with a fragment fallback.

| Pass | Target | Size | Format |
| --- | --- | --- | --- |
| 0 · Noise, at startup | 3D texture | 128³, mobile 64³ | `RGBA8` |
| 1 · Lava field | Two attachments | 512², mobile 256² | `RGBA16F` × 2 |
| 2 · Radiance pyramid | Mips of attachment 1 | 10 levels, mobile 9 | `RGBA16F` |
| 3 · Terrain and fountains | Colour, distance | Full | `RGBA16F`, `RG16F` |
| 4 · Spatter | Same colour, additive | Full | `RGBA16F` |
| 5 · Ash and steam | Light, distance | ½, mobile ¼ | `RGBA16F` × 2 |
| 6 · Composite and haze | Colour with mips | Full | `RGBA16F` |
| 7 · Finish | Canvas or read-back | Full | `RGBA8` |

### Pass 1 · Lava field

The field covers a square of ground whose centre and size come from the shot
table. No state carries over, so the domain can change at a cut. A close shot
gets 3 cm texels from the same 512² target.

* **Attachment 0, state:** temperature / 1450, surface height, wetness, crust
  mask.
* **Attachment 1, radiance:** pre-exposed linear RGB from the black-body
  function, and the emitting fraction in alpha.

**Two motions.** In the middle of a channel, crust floats as a rigid plug. Its
Voronoi cells live in channel coordinates `(z - U t, x - c(z))`, so they drift
forever without shear or reset. The age of a plate is its distance from the
vent divided by `U`. Its temperature follows from the cooling formula. A plate
splits at a time chosen by its hash, and the crack `F2 - F1` shows 1,400 K rock.

Near the banks and in open lobes, flow does shear. Use two-phase advection
there. Two phases offset by half a period hide each other's reset, but plain
blending pulses, because averaging two unrelated patterns lowers contrast.
Restore it:

```glsl
float a=fract(t/P+offset), b=fract(a+.5), wa=1.-abs(2.*a-1.), wb=1.-wa;
float n=(wa*(N(p-v*P*(a-.5))-m)+wb*(N(p-v*P*(b-.5)+K)-m))/sqrt(wa*wa+wb*wb)+m;
```

`m` is the mean of the noise and `K` decorrelates the phases. `offset` comes
from low-frequency noise, so the whole field never resets together. Test it by
plotting the variance over one period. It must stay within 3%.

**API notes.** Two colour attachments need `glDrawBuffers` in GL and WebGL 2.
WebGL 2 needs `EXT_color_buffer_float` or `EXT_color_buffer_half_float`.
Without either, store `c / (1 + c)` in `RGBA8`, as Thermocline does.

### Pass 2 · Light from below

This is the reason for the demo. The pyramid turns one emissive map into area
light for every surface and every plume sample.

**Average radiance, not temperature.** Emission grows so fast with heat that
the order matters. A texel that is half 1,400 K and half 700 K emits
1,225 cd/m². A texel at the average, 1,050 K, emits 8.3. That is why pass 1
writes a separate radiance attachment.

**Do not multiply by 1/r².** A receiver at height `h` over a flat emitter
sees two normalised kernels:

```text
downward irradiance   E   = pi  (K_E * L)     K_E = h^2 / (pi (r^2 + h^2)^2)
fluence, for ash      phi = 2pi (K_F * L)     K_F = h   / (2pi (r^2 + h^2)^1.5)
```

Both integrate to one, because a wider footprint exactly cancels the inverse
square. Falloff appears by itself when the footprint grows larger than the
source. An extra 1/r² would count it twice.

**Use two fetches.** One mip fetch has thin tails and misses small sources by
a factor of two or three. Two fetches fit the kernels closely:

| Kernel | Fetch A | Fetch B | Squared error, one fetch | Two fetches |
| --- | --- | --- | ---: | ---: |
| Irradiance | width 1.4 h, weight 0.80 | width 5.6 h, weight 0.20 | 0.027 | 0.001 |
| Fluence | width 1.7 h, weight 0.55 | width 6.8 h, weight 0.45 | 0.043 | 0.001 |

The error is summed over twelve disc sources of radius 0.3–3 h at offsets of
0–4 h.

```glsl
vec3 below(vec2 q,float h){            // fluence kernel, mean radiance
  float l=log2(max(1.7*h/texel,1.));
  return .55*textureLod(rad,q,l).rgb+.45*textureLod(rad,q,l+2.).rgb;}
```

Receivers use it as follows:

| Receiver | Light |
| --- | --- |
| Ash and steam at `p` | In-scattering per unit extinction: `albedo * below(p.xz, p.y) * 0.5 * T` |
| Tilted rock and snow | Flat ground cannot see a flat lamp. A facet sees `(1 - n.y) / 2` of the plane. Sample the pyramid along `n.xz` at 2, 8 and 32 m, and stop at higher terrain. |
| Flat snow and water | The fountains and the light returned by the plume |
| Near a fountain | A vertical line light, below |

`T` is the transmittance of the ash under the sample. Ash scatters forward
many times, so plain Beer-Lambert is too dark. Use the diffusion form
`T = 1 / (1 + 0.75 (1 - g) tau)`. Two coarse density samples toward the
ground give `tau`.

A fountain is a glowing cylinder of radiance `L`, radius `r` and height `H`.
On the ground at distance `d`, and in the air at `(d, y)`, both integrals close:

```text
E(d)      = L r d (1/d^2 - 1/(d^2 + H^2))
phi(d, y) = (2 L r / d) [(H - y) / sqrt(d^2 + (H - y)^2) + y / sqrt(d^2 + y^2)]
```

The seven of them are evaluated per surface pixel and every fourth plume step.

**API notes.** Use `glGenerateMipmap` in GL and WebGL 2. WebGPU has no
equivalent, so draw nine small fullscreen passes that average 2 × 2 texels.
Clear a two-texel border so clamped fetches fade to black. Bilinear blocks can
show on smooth walls at high levels. Terrain therefore uses a four-tap cubic
B-spline fetch. The plume jitters its sample position instead.

### Pass 3 · Black body, terrain and fountains

**Black body.** Integrate Planck's law against the
[analytic CIE fits by Wyman, Sloan and Shirley](https://jcgt.org/published/0002/02/01/)
offline, convert to linear sRGB, and keep a fit in `u = 1000 / T`. The error
against the integral is under 0.3% in red and 0.01 in G/R from 600 to 1,450 K.

```glsl
vec3 lava(float T){float u=1000./T;                  // cd/m^2, linear sRGB
  float r=exp((.40845*u-23.65742)*u+25.70635);
  return r*vec3(1.,max((.24498*u-.72003)*u+.50639,0.),0.);}
```

Real lava is redder than sRGB can show and its blue is slightly negative. Set
blue to zero. AgX adds the yellow and white of the hottest parts. Rock below
800 K gives no visible light at any exposure in the film and can skip the call.

**Terrain.** March the height stored in pass 1 inside the domain and the
analytic ridge outside it. Refine the hit with bisection, then add detail from
the shared functions at pixel scale. Fade each octave before it reaches one
pixel.

* **Old basalt:** angular blocks from ridged noise, albedo 0.05, wet near melt.
* **Pahoehoe:** ropes from folded sine noise, perpendicular to the flow, only
  where the crust is 900–1,150 K and slows against a bank.
* **Snow:** covers slopes with `n.y > 0.8`. It melts within
  `0.9 sqrt(t - t_open)` metres of the flow. The edge is wet and dark first,
  then bare.
* **Close cracks:** re-evaluate the Voronoi crack per pixel. The 512² field
  lights the scene, but the camera never sees its texels.

**Fountains.** Each vent is a bounded cylinder with radius `r(y)`. Smooth-union
three displaced strands near the base, where the lava is still a sheet. March
at most 24 steps inside the bound as an emissive medium that absorbs its own
light. Temperature falls outward from 1,450 K at the core.

**Outputs.** Colour goes to `RGBA16F`. Distance and haze strength go to
`RG16F`. Keep distance out of the colour alpha: pass 4 must read it while
writing colour, and WebGL 2 forbids that on one texture.

### Pass 4 · Ballistic spatter

There is no simulation and no buffer. Particle `i` belongs to a vent and
relaunches with period `P_i` of 5–8 s. The vertex shader works out everything
from the vertex index:

```text
k   = floor((t - phase_i) / P_i)       launch number
t0  = phase_i + k P_i                  launch time
v0  = direction(hash(i, k)) sqrt(2 g H_vent(t0)) (0.6 + 0.5 rnd)
p(t)= p0 + v0 D(1 - exp(-s/D)) + g_vec D (s - D(1 - exp(-s/D)))      s = t - t0
```

`D` is the drag time, 2–9 s by clot size. A burst launches faster clots
because `t0` reads the same `H_vent` that the fountain uses.

| Tier | Particles | Vertices |
| --- | ---: | ---: |
| Native and desktop | 40,000 | 240,000 |
| Mobile or `?eco` | 8,000 | 48,000 |

Each particle is a quad stretched from `p(t - 1/240)` to `p(t + 1/240)`, a
180° shutter at 60 fps. Divide its brightness by the stretch, so that motion
never adds energy. Keep it at least one pixel wide and scale its opacity
instead. Discard it behind the stored distance. Its temperature uses the
cooling formula.

**API notes.** Draw into a second framebuffer that holds only the colour
texture, so the distance texture is free to read. Use `glDrawArrays` with `gl_VertexID` in GL and WebGL 2, and
`vertex_index` in WebGPU. Additive blending into `RGBA16F` works in all three
with the extension from pass 1. The `RGBA8` fallback blends at reduced range.

### Pass 5 · Ash and steam

Buoyant plume theory gives the shape. The radius grows with height as
`6 + 0.12 y`. Wind bends the axis to `x = 0.017 y^1.5` metres. Sample noise in
coordinates of travel time, as in the fountains, so folds roll upward without
stretching.

| Medium | Where | Albedo | Phase |
| --- | --- | ---: | --- |
| Ash | Above the fountains to 220 m | 0.35 | Two lobes, g = 0.6 and -0.2 |
| Steam | Where lava meets snow, below 14 m | 0.99 | One lobe, g = 0.5 |

This white vapour is steam from meltwater. The term *laze* belongs to lava
entering the sea, so do not use it in the texts.

* March front to back between the bounds of plume and steam. Use 64 steps on
  desktop, 40 on mobile and 24 with `?eco`. Take long steps in empty space and
  halve them on the first hit.
* Offset each ray with a fixed blue-noise hash of its pixel. Do not animate
  the offset, or the video will shimmer.
* Stop at a transmittance of 0.01.
* Write scattered light with transmittance in alpha, and mean distance weighted
  by opacity in the second attachment.
* Attenuate the dawn sky with one density sample toward the east. The blue rim
  on the smoke comes only from this term.

### Pass 6 · Composite and heat haze

Rebuild the plume at full size from its four nearest texels. Weight each by
bilinear distance and by `exp(-|d_full - d_plume| / (0.05 d_full))`. If all
weights vanish, use the texel with the nearest distance.

Then bend the background. Offset the lookup by the gradient of a rising noise,
scaled by haze strength over distance, up to 0.4% of image height. Reject an
offset whose sample lies in front of the pixel, so foreground rocks stay sharp.
Generate mips of the result for the bloom.

### Pass 7 · Finish

1. **Bloom:** twelve golden-spiral taps, at angles of 2.39996 radians, on mips
   2 to 6 of the scene. Radii are fractions of image height. Weight each tap by
   `1 / (1 + luminance)` to stop single particles from sparkling. The `Bloom`
   button switches it off.
2. **AgX:** inset matrix, log2 from -12.47393 to 4.026069, sixth-order curve,
   outset matrix. The two matrices are exact inverses. The result is already
   display-encoded, so no gamma follows.
3. **Grade:** at most 1.15 saturation, a light vignette, the master fade and a
   hash dither. The dither is zero on black frames.

The title needs no pass here. Its glyph distances live in `common.glsl`, where
pass 1 uses them for heat and pass 3 for height and edges.

### Budgets

Thermocline takes 44–58 ms per 720p frame and 232 ms per 4K frame on the
RTX 3090, measured from its native `video` stream with read-back. TEFRA must
look better and run faster.

| Pass | 720p, ms | 4K, ms |
| --- | ---: | ---: |
| 1 and 2 · Field and pyramid | 0.4 | 0.4 |
| 3 · Terrain and fountains | 4.0 | 32 |
| 4 · Spatter | 0.6 | 1.5 |
| 5 · Ash and steam | 5.0 | 38 |
| 6 and 7 · Composite and finish | 1.0 | 8 |
| **Total** | **11.0** | **80** |

Gates on the RTX 3090: 60 fps live at 720p, and at most 110 ms per 4K frame
including read-back. These are goals until Milestone 1 measures them.

On phones, a scaler may change the plume between ½, ⅓ and ¼ size after 30 slow
frames. It runs only during live web playback. Seeking, native export and
tests always use the fixed size.

## Sound

`src/score.asm` renders the film. `web/synth.c` repeats it operation by
operation, in the same order, with `-ffp-contract=off`. Neither calls a system
`sin` or `exp`. Both use the same short polynomials in float32, so the two
soundtracks match bit for bit in every browser.

### Shared clock

* The audio reads `events.inc` and the PCG hash. It evaluates the same
  `H_i(t)` as the shader, 240 times per second, and interpolates.
* Crust cracks come from the same cell hashes that split the plates in pass 1.
  The 64 largest visible splits get a sound.
* Pan follows the vent's position in the frame, from the shot table.
* Attacks land on the event's frame. No distance delay is applied, because
  cuts would make it look like an error.

| Layer | Synthesis | Driven by |
| --- | --- | --- |
| Ground | 28 and 36 Hz sines with slow drift, plus their second and third harmonics so small speakers still suggest them | `front(t)`, then total height |
| Roar | Brown and pink noise through two moving band-passes, 90–700 Hz | `sum H_i`, brighter with height |
| Bursts | Noise swell with a 0.8 s rise and a falling 60 → 35 Hz tone | Events 2–12 |
| Clots | Short, damped 120–300 Hz thuds | Landing times of the 48 largest clots |
| Basalt | Grains of 2–12 ms through glassy resonators at 1.8–6 kHz | Plate splits and event 15 |
| Steam | High-passed noise above 2.5 kHz with a slow flutter | Melt rate, events 1, 10 and 14 |
| Wind | Two low band-passes. Alone in the first and last bars. | Shot table |

### Score

E Phrygian, 60 BPM, 17 bars. The F natural against E is the whole idea: a
half-step that never settles until the lava does.

| Bars | Act | Music |
| --- | --- | --- |
| 1–3 | I | Silence, then one low E on cello, barely above the wind. The F enters with the crack's glow. |
| 4–8 | II | Rupture on the bar line. Low brass on E and B, timpani on beats 1 and 4, cellos climb E–F–G. |
| 9–13 | III | The full chord opens over F. Timpani roll from 40 s to the peak at 44 s, then one bar without drums. |
| 14–17 | IV | Everything leaves but the cello. It resolves F to E as the title turns black. The last sound is a crack. |

Build cello and brass from three detuned, filtered saws with bow or breath
noise. Build timpani from five inharmonic modes. A four-line feedback delay
network with a Householder matrix gives a 3.2 s tail.

Peak stays at or below -1 dBFS. DC stays under 0.005. The last 100 ms are
silent. `audio` contains everything and `music` leaves out the foley.

## Web editions

| | `TEFRA.html` | `TEFRA.webgpu.html` |
| --- | --- | --- |
| Renderer | WebGL 2 | WebGPU |
| Shaders | Native GLSL adapted by `web/web.py` | WGSL from `tools/wgsl/generate.py` |
| Mips | `generateMipmap` | Fragment downsample passes |
| Noise bake | 128 fragment slices | Compute |
| Opens | Everywhere, including `file://` | From the gallery, when it finds a hardware adapter |
| Fallback | `RGBA8` targets without float extensions | `useWebGL2()` |

Start from Thermocline's `web/` folder. Keep its loader, `ready()` throttle,
`resizeTargets()` and `?eco`. Set `WASM_FLAGS = ("-Oz", "-mbulk-memory")`.
Compile all programs before checking any of them.

Mobile targets, measured on a real Adreno phone in Chrome: 30 fps at 720p with
a 256² field, 8,000 particles, a ¼-size plume and 40 steps. Without a device,
report the figure as untested.

The judge runs without a GPU in CI. Keep `--verify-web` for TEFRA under eight
minutes on four cores. Its own limit is 20 minutes, and GitHub's machines are
slower than ours.

Catalog entry, added in Milestone 4:

```json
{"dir": "TEFRA", "title": "Tefra", "id": "38", "hero": "ceiling", "thumb": "ceiling",
 "seconds": 68, "grid": [1280, 720], "cover": 2640, "genre": "Fissure eruption",
 "description": "A fissure opens in a snowbound plain. Fountains of lava light their own ash from below until dawn, when the last channels set into basalt.",
 "author": "Marcos Saraiva", "year": 2026,
 "film": true, "category": "cinematic", "track": "pure-asm", "webgpu": true,
 "tags": ["volcano", "lava", "global-illumination", "volumetric", "4k"]}
```

## Files

```text
TEFRA/
  Makefile  README.md  PLAN.md
  src/      main.asm  gpu.asm  score.asm  events.inc
  shaders/  common.glsl  quad.vert  noise.frag  field.frag  scene.frag
            spatter.vert  spatter.frag  plume.frag  composite.frag  finish.frag
  tools/    kit/  wgsl/  events.py  check.py  bench.py
  web/      web.py  demo.js  render.js  gpu.js  synth.c  wgsl/
  docs/     ceiling.jpg  rupture.jpg  crust.jpg  title.jpg
```

The command line matches Thermocline: no argument plays live, `<frame> [4k]`
writes one RGBA frame, and `video [4k]`, `audio` and `music` stream to stdout.

The root `Makefile` finds every folder that has a `Makefile`, and CI runs
`make check` on all of them with software rendering. From the first commit,
`make -C TEFRA check` must pass there and render at most six 720p frames.

## Milestones

### 1 · Vertical slice

One shot, frames 2400–3119, native and silent. This decides whether the film
gets made.

1. Copy Thermocline's host. Remove its scene. Run `sync.py TEFRA`. Make
   `audio` and `music` write 68 s of silence.
2. Write `common.glsl` with the hash, fissure, fountains, cooling and black
   body.
3. Add passes 1 and 2. Check the pyramid against a brute-force integral at 32
   points in a test script.
4. Add pass 3 with snow, basalt and fountains. Light it only from below.
5. Add pass 5, then composite, bloom and AgX. Spatter may be a stand-in.
6. Render frames 2400, 2640 and 2880 at 720p and 4K, and a 12-second clip.
7. Run passes 1 and 2 in a bare WebGL 2 page, to find portability problems
   while they are cheap.

**Gate.** Stop and review the images with the user before Milestone 2.

| Check | Pass |
| --- | --- |
| Side by side with Thermocline frame 2652 at 4K | The user prefers TEFRA |
| Pyramid switched off | The image clearly loses its light |
| Plume | Orange below, dark above, no visible mip blocks or banding |
| Crust and flow over 12 s | No pulse, no reset, no crawling texture |
| Pyramid against brute force | Within 10% at 32 points |
| Speed on the RTX 3090 | 60 fps at 720p, 4K within 110 ms |
| Size | ELF at most 34 KiB, without score |
| Determinism | Frame 2640 identical alone, in sequence and twice |

If the picture misses, spend at most two rounds on it. Change the plume's
shape and density first, then the exposure, then the fountains. If it is still
no better than Thermocline, stop and rethink the film.

### 2 · The film

Add all nine shots, ballistic spatter, melting snow, crust plates, haze and the
title. Render one still per second and a silent 720p preview.

**Gate.** Both end frames are black. Fifty random frames match sequential
export. The flash measurement passes. The title reads at 320 × 180. The ELF is
at most 42 KiB.

### 3 · Sound

Write `score.asm`, then `synth.c`. Add a sync check to `tools/check.py`: each
audio onset falls within one frame of its event.

**Gate.** Native and WebAssembly PCM have the same SHA-256. Levels, DC and tail
pass. The user approves the mix. The ELF is at most 50 KiB.

### 4 · Web

Port to WebGL 2, then WebGPU. Compare 97 frames in each edition with the native
film by eye and by mean error, not by hash. Tune the mobile tier on a device.
Add the catalog entry, README and artwork.

**Gate.** `judge.py --demo TEFRA --verify-web` and `judge.py --all --verify-zip`
pass. Both pages meet their size targets. Both open from `file://`.

A maintainer adds the PCM hash to `site/test.cjs`, which protects its list.

### 5 · Release

Export 4K60 with `make uhd`, about six minutes at 80 ms per frame plus
encoding. Decode the file and check frame count, duration and the last frame.
Update the root README and ROADMAP. Then, each with the user's approval: upload
to @64kib, add the link, commit, push and deploy.

## Risks

| Risk | Early sign | Response |
| --- | --- | --- |
| The plume looks like a flat orange fog | Milestone 1, frame 2640 | Raise contrast of the density. Lower albedo before adding steps. |
| Mip blocks in smooth ash | Slow plume areas | Cubic fetch for the coarse level |
| Lava reads as a texture | Shot 5 | Per-pixel cracks and height, larger plates |
| Sparkling particles in 4K | Bloom on frame 2640 | Minimum width, luminance weight |
| Terrain march is too slow | 4K above 110 ms | March the stored height only, fewer bisections |
| Slow shader compile on Windows | First open above 3 s | Split pass 3 into terrain and fountains |
| `RG16F` or float blend missing on a phone | Milestone 1 page | `RGBA8` path with fewer particles |
| WebGPU page above 48 KiB | Naga output | Drop unused functions, share `common` once |

Cut in this order: far ridge detail, pahoehoe ropes, plate overturns, particle
count. Never cut the pyramid, the plume resolution on desktop or the title.

## Next

Milestone 1 starts with the host, `sync.py TEFRA` and `common.glsl`. It touches
only `TEFRA/`.

[Collection](../README.md) · [Roadmap](../ROADMAP.md)
