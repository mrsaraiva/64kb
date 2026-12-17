# 64kb · Demo plans

The [collection](README.md) includes thirty-one demos. [Season 3](#season-3--animes--cartoons) is in development.
The [pixel art series](#pixel-art-series) keeps its planned numbering across three console generations.
Each Linux x86-64 executable has its own 65,536-byte ceiling.
The six plans below follow PERIHELION and retain their original design targets.

| Order | Working title | Running time | The shot to build first |
| --- | --- | ---: | --- |
| 02 | [CARILLON](#02--carillon) | 48 s | A falling bead plays an entire cathedral. |
| 03 | [HADAL](#03--hadal) | 56 s | A whale becomes visible in the darkness it leaves behind. |
| 04 | [LAST TRAIN](#04--last-train) | 60 s | Two trains pass and exchange cities in their windows. |
| 05 | [PAPER TIGER](#05--paper-tiger) | 40 s | A running tiger unfolds into a single square of paper. |
| 06 | [PALIMPSEST](#06--palimpsest) | 64 s | A thousand years of a city print themselves onto one sheet. |
| 07 | [SERTÃO](Sertao/) | 80 s | A hawkmoth finds a night-blooming mandacaru in the dry Caatinga. |

## 02 · CARILLON

**Built** · [Player and source](Carillon/) · 42,776 bytes on the reference toolchain.
The finished version uses a NASM synthesizer and embedded GPU shaders.

*One continuous descent through a musical instrument the size of a cathedral.*

**0–12 s.** In a black belfry, a brass bead rolls out of the mouth of a
stone bird. We follow it down a polished groove. The first impact rings
a tiny bell. Its vibration shakes dust off the arch above.

**12–36 s.** The bead splits a stream of others into a branching fugue.
The camera falls through ranks of tuned bells, rotating pin drums and
rose windows. Every strike lights a pane of colored glass. A full chord
finally shows us the size of the nave.

**36–48 s.** We lose sight of the original bead. Its reflection travels
across a huge bronze surface. The camera pulls back just far enough to
show the entire cathedral hanging inside the last bell. It strikes once.

**How it fits.** Write the music first. Each event holds a time, pitch,
velocity and lane. Solve the ballistic arc between successive strike points
for a given bead. Assign a spare bead when the arc would cross a wall or
require an implausible launch speed. Generate the architecture from repeated
radial bays, with a small mesh vocabulary for arches, bells and rails.
Rasterize a shadow map for the moving mechanism. Use a panoramic lookup
generated from the nave for curved brass reflections.

**Sound.** Give each bell six decaying, slightly inharmonic partials. Pan
by position at impact. Feed the same event into the hammer, dust, glass
and synth. Leave the final four seconds to the low bell and its echoes.

**First test.** Render an eight-second canon with three beads and twelve
strikes. At 60 fps and 48 kHz, frame *n* starts at sample *800n*. Check
each audio onset against its contact frame, then watch at quarter speed
for interpenetration. If the geometry fails, use fixed lanes and hide the
returns behind the organ pipes. Keep the strike timing exact.

## 03 · HADAL

**Built** · [Player and source](Hadal/) · 34,608 bytes on the reference toolchain.

*An encounter in the deep ocean, lit entirely by living things.*

**0–16 s.** A luminous particle drifts through a field of what look like
stars. The camera changes focus. Each point is a translucent, pulsing
animal. A slow pressure wave turns them on in sequence.

**16–40 s.** A moving patch of absolute black interrupts the field. It
takes several seconds to recognize a whale passing between us and the
light. The camera slides beside its flank. A constellation of organisms
ignites along the bow wave, tracing the ridge of a fin.

**40–56 s.** The tail turns overhead and sweeps the colony into two great
vortices. One small light hangs back, returning us to the opening frame.

**How it fits.** Sweep changing elliptical sections along an animated
spine. Attach fins and flukes in local coordinates. Rasterize the animal
to depth before drawing the plankton. Generate positions by hashing cells
in a camera-centered volume. Displace each point with a traveling pressure
front and a pair of analytic vortices. A low-resolution light volume gives
the brightest clusters a halo with depth-dependent absorption.

**Sound.** Start with widely spaced clicks reflected through a bank of
delays. Stretch a low, sliding harmonic tone across the passage. Briefly
filter the high frequencies as the body occludes the colony.

**First test.** Make the whale recognizable in a silent, monochrome
six-second shot with no direct illumination. Check that particles in
front remain visible while those behind disappear. If scattered light
washes out the profile, replace the volume with depth-aware glow and put
the saved bytes into the motion of the flukes.

## 04 · LAST TRAIN

**Built** · [Player and source](LastTrain/) · 42,800 bytes on the reference toolchain.

*A rainy midnight journey through two versions of the same city.*

**0–20 s.** We sit inside an empty carriage. Amber lamps pass over worn
vinyl seats. Raindrops merge on the window, each carrying a tiny inverted
skyline. A paper ticket trembles on the seat opposite.

**20–44 s.** A second train draws alongside. Through its windows we see
the same streets in daylight, overgrown with trees. The trains reach
identical speeds. For one bar, the windows align and the rain seems to
stop. Then a station pillar wipes across the frame.

**44–60 s.** We emerge into the green city. The other train recedes with
the night still inside it. In the last droplet on our window a neon sign
continues to blink.

**How it fits.** Build one district from a seeded street grid. Share the
buildings between two palettes and swap rooftop equipment for foliage.
Draw the second city into a smaller framebuffer and project it through
the passing train's window masks with its own camera offset. Use a glass
height field for refraction, thin trails and merging drops. Keep separate
depth layers for the interior, nearby pillars, trackside blocks and skyline.

**Sound.** Turn the wheel rhythm into a drum track. Let each rail joint
advance the bass sequencer. As the trains synchronize, tune the electric
motor whine into the harmony. The last brake squeal resolves into birdsong.

**First test.** Build the alignment and exchange before modeling the
carriage. Follow one landmark through three moving windows and check
parallax frame by frame. Render frames in reverse order to expose hidden
simulation state. If dual rendering is too slow, draw the distant city
into a cylindrical panorama at startup and keep the nearest blocks in 3D.

## 05 · PAPER TIGER

**Built** · [Player and source](PaperTiger/) · 38,704 bytes on the reference toolchain.

*An origami performance in ivory, vermilion and black ink.*

**0–10 s.** An ink brush draws three strokes across a square of paper.
A mountain fold lifts the first stripe. Two corners twitch into ears.

**10–30 s.** The tiger bounds across a white tabletop. Each landing
creases the surface into a new obstacle. Under low, raking light the
paper fibers become as prominent as fur. The tiger leaps toward us.

**30–40 s.** At the apex, its silhouette opens like a fan. The paws,
face and tail unfold. A flat sheet lands exactly where it began. The
three brush strokes now make sense as a drawing of the animal.

**How it fits.** Design the flat crease pattern and folded silhouette
together. Store quantized 2D vertices, triangle indices, parent edges
and a small set of hinge angles. Compute rigid transforms down a fold
tree. Animate a repeating gait with phase offsets for the paws and a
traveling bend along the tail. Keep ink in sheet coordinates through
every pose. Cast sharp contact shadows and let thin backlit facets
transmit a little warm light.

**Sound.** Filter short bursts of noise according to hinge speed. Turn
the landing impacts into a syncopated percussion line. A plucked-string
delay follows the arc of the jump.

**First test.** Start with one head and foreleg. Unfold them in a single
uncut camera move. Check edge lengths, detached seams and intersecting
facets. This is the largest geometry risk in the series. If a single
uncut sheet proves impractical, use overlapping paper cutouts and show
the layers separating in the final shot. Describe that version as paper
puppetry.

## 06 · PALIMPSEST

**Built** · [Player and source](Palimpsest/) · 46,872 bytes on the reference toolchain.
The renderer uses a height field for the flood and three procedural ink plates.

*A moving woodcut of one city, seen from one fixed hill over a millennium.*

**0–16 s.** A block of dark wood fills the screen. A fine white line
cuts a river through the grain. The first impression reveals a ferry,
a chapel and a row of houses. The press lifts with a wet, sticky sound.

**16–40 s.** Each turn of the press adds another generation. Footpaths
become avenues. The ferry gives way to a bridge. Roofs rise, chimneys
appear, and a railway slices through the old wall. Three ink colors slip
slightly out of register.

**40–56 s.** A flood spreads across the valley. Ink runs through the
streets. The water recedes, leaving the erased neighborhoods visible
as pale scars. New houses follow the old paths.

**56–64 s.** Pull back from the print. The river is the lifeline in the
palm of the hand holding the page. Hold long enough to see the ferry
cross it once more.

**How it fits.** Generate the street graph and parcel boundaries once.
Assign birth, replacement and flood dates to lots. Reuse the same roof
and wall grammar across eras. Rasterize depth, surface direction and
material IDs, then cut contours and directional hatching in object
coordinates. Accumulate three ink plates with slight registration errors.
Use a low-resolution diffusion pass during the flood. Build the final hand
as a relief from a few tapered curves, shaded by the same engraving pass.

**Sound.** The press supplies the downbeat. Transform the ferry bell into
a factory whistle through the same resonator. At the flood, choke off
the rhythm and let the first bell return from a distance.

**First test.** Print one street at three dates and track a single roof
through a slow zoom. Reject any hatching that crawls over fixed masonry.
If the ink simulation flickers, drive the flood with a precomputed
elevation field and a moving absorption front.

## 07 · SERTÃO

**Built** · [Player and source](Sertao/) · 59,176 bytes on the reference toolchain.

*Há beleza mesmo onde a água é pouca.*

A photorealistic passage from sunset to dawn in the Sertão Central of
Ceará. The last sunlight catches a low reservoir beneath Quixadá's rock
domes. Stars turn behind the thorns. A white mandacaru flower opens and a
hawkmoth settles into a hover. At dawn the camera returns to the same
stones and the same waterline, now lit from the east.

**First test.** Render six seconds of petal transmission, wing blur and
the moving shadow of the moth. [Full shot plan and technical tests](Sertao/PLAN.md).

## Byte targets

Each column below is an independent stripped executable. Units are KiB
(1,024 bytes). The reserve covers page alignment, integration and late
changes. No row assumes an executable packer.

| Allocation | Carillon | Hadal | Last Train | Paper Tiger | Palimpsest | Sertão |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| ELF, imports, SDL2, clock, export and dispatch | 9 | 9 | 9 | 9 | 9 | 9 |
| Synth, instruments and score | 6 | 5 | 6 | 5 | 6 | 6 |
| Geometry, scene data and movement | 17 | 16 | 19 | 22 | 19 | 15 |
| Visibility, materials and lighting | 15 | 17 | 15 | 12 | 13 | 17 |
| Signature effect and finishing | 8 | 9 | 8 | 7 | 10 | 10 |
| Camera, editing and titles | 3 | 2 | 3 | 3 | 2 | 3 |
| **Planned payload** | **58** | **58** | **60** | **58** | **59** | **60** |
| **Reserve** | **6** | **6** | **4** | **6** | **5** | **4** |
| **Ceiling** | **64** | **64** | **64** | **64** | **64** | **64** |

A local size probe kept PERIHELION's ELF layout, startup, SDL2 playback,
frame and audio export, parallel dispatch and complete stereo score. With
the graphics routines replaced by empty returns, it linked to **9,608
bytes** and produced the same audio as the original. The first two rows
allow 14–15 KiB together for new timing and instruments. ELF page padding
can move when code changes, so measure the whole file at each milestone.

## Build order and release checks

Start with **CARILLON**. Its impact timeline tests the link between
picture and sound in a few seconds. The same idea can drive bioluminescence,
rail joints, paper folds and the printing press in later demos.

1. **Prove the shot.** Build only the first test for each concept. Keep
   the untextured version until timing and silhouettes work at 720p.
2. **Measure early.** Link a standalone NASM player using the existing
   Linux, SDL2, libgomp and glibc approach. Count every embedded table and
   instrument. Inspect section sizes after each major pass. Move repeated
   data into seeded generators when a column exceeds its target.
3. **Make time deterministic.** Generate every shot from a frame number,
   seed and event list. For effects with history, cache checkpoints in
   memory and replay from the nearest one. Compare sequential capture
   with random seeks. Update the score length and loop bounds per demo.
4. **Finish and release.** Give each demo its own directory and Makefile
   when implementation begins. Test silent playback, stereo output, first
   and last frames, loop continuity and offline export. Aim for 720p live
   playback and native 4K60 capture. Measure frame time separately from
   file size. Every distributed player must fit in 65,536 bytes.

## Pixel art series

Each executable draws at a period-inspired resolution. The two 4K60
presentations are Pixel Perfect (integer scaling) and CRT Edition
(scanlines, phosphor mask, persistence, bloom and curvature). Keep the
artwork, type and instruments inside the same 65,536 bytes. Plan the
first production tests around the lighthouse beam, the kite and the
two versions of the living room.

| ID | Demo | Era | Length | Status |
| --- | --- | --- | ---: | --- |
| 08 | [The Last Lighthouse](LastLighthouse/) | NES | 64 s | Built |
| 09 | [Pocket Universe](PocketUniverse/) | Master System | 48 s | Built |
| 10 | [Aquarela](Aquarela/) | SNES | 96 s | Built |
| 11 | [After Hours](AfterHours/) | Neo Geo | 80 s | Built |
| 12 | [Redline](Redline/) | Mega Drive | 72 s | Built |
| 13 | [Memory Card](MemoryCard/) | PlayStation | 90 s | Built |
| 14 | [The Floating Kingdom](FloatingKingdom/) | PlayStation / Saturn | 96 s | Built |
| 15 | [Nocturne](Nocturne/) | Saturn | 84 s | Built |

### 08 · THE LAST LIGHTHOUSE

**Built** · [Player, film notes and source](LastLighthouse/) · 34,536 bytes.

A keeper crosses the rocks and climbs 127 steps during a storm.
Lightning reveals a huge ship drifting offshore. When the lamp finally
turns, its first sweep reveals dozens of small boats around the ship.

Build a 256 × 240 study of the beam moving through rain, with deep blue
and violet tile palettes, a few poses for the keeper, animated breakers
and a dither pattern that discloses the boats progressively. Two pulse
voices, a triangle bass and a noise channel carry both score and storm.

### 09 · POCKET UNIVERSE

**Built** · [Player, film notes and source](PocketUniverse/) · 38,624 bytes.

A child looks into a raindrop. An ocean, microorganisms, cities, planets
and galaxies pass through the frame. Deep inside the last galaxy a child
looks into the same drop. The last frame leads directly into the first.

Start with the loop seam. Match the eye, the drop and the planet in screen
space. Cycle saturated tile palettes and use plasma tunnels to bridge
scales. Add a voice to the same short melody at each descent.

### 10 · AQUARELA

**Built** · [Player, film notes and source](Aquarela/) · 46,824 bytes.

A pencil sketch fills with colour. A kite drifts from a rooftop in Rio
across Minas Gerais, the Cerrado, the Pantanal, the Amazon and Lençóis
Maranhenses. A second child finds it on a northeastern beach at sunrise.
Draw at 320 × 224, with scrolling planes, tiled clouds, rotating fields
and scanline reflections. Pass a Brazilian instrumental melody between
guitar, electric piano and flute over bass and percussion.

### 11 · AFTER HOURS

**Built** · [Player, film notes and source](AfterHours/) · 46,816 bytes.

The arcade owner locks up. At midnight, the characters leave the cabinets.
A car races under the machines, a dragon joins a game of table tennis
and a robot plays drums. At six they scramble back. One token remains.

Prototype the token spinning on the reflective floor between two working
miniature games. Use the cabinet screens to light large animated sprites
and smoke. Give the robot a drum part in a jazz fusion arrangement with
slap bass and FM keys.

### 12 · REDLINE

**Built** · [Player, film notes and source](Redline/) · 38,616 bytes.

A red sports car races from the city through a tunnel and mountain road,
past an airfield and down to the sea as the sun touches the horizon.
Begin with the tunnel exit and the first glimpse of water in the distance.

Use per-scanline road offsets, scaled roadside sprites and palette bands
for the sky. The reflections crossing the bodywork must follow the same
lights that cross the road. Write a synthwave score around an FM lead.

### 13 · MEMORY CARD

**Built** · [Player, film notes and source](MemoryCard/) · 38,624 bytes.

In 1998, two children play in a living room. Sunset filters through
blinds across a patterned sofa, fan, soda and console. Dive into the
memory card for a series of low-poly adventures. Return thirty years
later to a room under dust covers. An adult hand powers up the CRT.
The screen asks “Continue?”

Block both versions of the room from one locked camera at 320 × 240.
Generate background plates, 32 × 32 and 64 × 64 textures, affine mapping,
vertex jitter, Gouraud lighting and dithered gradients. Age the same
piano and string motif across the cut.

### 14 · THE FLOATING KINGDOM

**Built** · [Player, film notes and source](FloatingKingdom/) · 34,536 bytes.

A small airship passes giant roots supporting cities, aqueducts, mills
and ruined towers. Sky creatures disappear into an eclipse. The ship
descends beneath the clouds to reveal what holds the islands aloft.

Prototype the descent with one near island against distant silhouettes.
Mix shaded polygons with sprites in depth, distance fog and animated
waterfalls. Harp, oboe, timpani and a synthesized choir follow the ship.

### 15 · NOCTURNE

**Built** · [Player, film notes and source](Nocturne/) · 34,520 bytes.

A black cat crosses snowy rooftops, passing lit windows, a railway,
a library, a cathedral and an opera house. In dreams, furniture floats,
books become birds and staircases fold back on themselves. At dawn the
cat curls up beside an elderly woman.

Start with a single leap from a snowy roof into a warm window. Give the
cat a fluid silhouette, separate snow planes and palette changes under
each lamp. Turn a music-box tune into a waltz for piano, cello and clarinet.

---

## Season 2 · Demos 16–30

Each new Linux x86-64 executable keeps the same **65,536-byte (64 KiB)** ceiling
and strict runtime generation rule (zero external art, fonts, models or samples).

### Silicon series (16–19) · Strict hardware tributes

| ID | Demo | Target Hardware | Native Grid | Length | Status |
| --- | --- | --- | --- | ---: | --- |
| 16 | [6502](6502/) | NES / Famicom (Ricoh 2A03 + 2C02 PPU) | 256 × 240 | 64 s | Built (55,000 B) |
| 17 | [Z80](Z80/) | Master System (Z80 + VDP 315-5124 + SN76489) | 256 × 192 | 64 s | Built (59,120 B) |
| 18 | [68000](68000/) | Mega Drive / Genesis (68k + VDP YM7101 + YM2612) | 320 × 224 | 72 s | Built (50,904 B) |
| 19 | [65816](65816/) | SNES / Super Famicom (5A22 + S-PPU + SPC700) | 256 × 224 | 72 s | Built (46,824 B) |

#### 16 · 6502 (NES)
Strict 2C02 PPU rules: 256 × 240, authentic 54-color NES master palette, 16 × 16 attribute-cell color constraints (3 colors + universal background per cell), 8 × 8 tile/sprite grammar, and scanline IRQ / Sprite-0 raster splits. Audio: 2A03 (2 pulse channels with duty-cycle shifts, 1 quantized triangle bass, LFSR noise percussion, and DPCM accents).
*Concept:* A journey inside a 6502 cartridge and silicon die whose copper traces unfold into streets, byte-bridges, and register castles (`A`, `X`, `Y`, `PC`), culminating in a multi-band raster-split horizon pulsing with a 2A03 fugue.

#### 17 · Z80 (Master System)
Strict VDP 315-5124 rules: 256 × 192, authentic 6-bit RGB palette (64 possible colors; 16 BG + 16 sprite colors), crisp 8 × 8 tiles with H/V flip, saturated flat shading, and per-row horizontal scroll. Audio: SN76489 PSG (3 square waves + 1 noise channel).
*Concept:* A nocturnal clockwork and geometric-neon factory driven by 3.58 MHz T-states — interlocking tile gears, palette-cycled 1986 Tokyo signage, and a horizontal sync sweep revealing the Z80 architecture in stark silhouette.

#### 18 · 68000 (Mega Drive)
Strict YM7101 VDP rules: 320 × 224, authentic 9-bit RGB palette (512 colors, 4 × 16-color sub-palettes = 61 simultaneous colors), dual scroll planes (Plane A/B) with per-scanline horizontal scroll and per-column vertical scroll, Shadow/Highlight mode, and checkerboard/vertical dithering for CRT translucency. Audio: 6-channel YM2612 FM synthesis (slap bass, brass, metallic leads) + PSG percussion.
*Concept:* High-speed "blast processing" demoscene showcase — metallic line-scroll corridors, scanline-rippled water reflections, chrome spheres shaded via Shadow/Highlight, and a driving 60 fps YM2612 FM bass/brass arrangement.

#### 19 · 65816 (SNES)
Strict S-PPU rules: 256 × 224, 15-bit BGR palette (32,768 colors), Mode 7 affine plane rotation & perspective via HDMA, HDMA per-scanline sky/color gradients, hardware additive/subtractive Color Math translucency, and Mosaic transitions. Audio: SPC700-inspired 8-channel sampled voices with signature warm hardware echo/reverb.
*Concept:* A celestial observatory floating above a Mode 7 sea of clouds; a crystal dome opens with additive Color Math, astrolabes spin in HDMA perspective, and the camera dives through cloud layers into a sunken temple filled with lush SPC700 harp, choir and strings.

### Hardware museum (20–24)

| ID | Demo | Target Hardware | Native Grid | Status |
| --- | --- | --- | --- | --- |
| 20 | [Copperlist](Copperlist/) | Amiga 500 (OCS · 12-bit · Copper bars · Dual Playfield · Paula 4ch) | 320 × 256 | Built (55,008 B) |
| 21 | [Dot Matrix](DotMatrix/) | Game Boy DMG-01 (4 olive LCD shades + ghosting + Bayer dither) | 160 × 144 | Built (50,912 B) |
| 22 | [Shibuya 1994](Shibuya1994/) | NEC PC-9801 (640 × 400 · 16 of 4,096 colors · OPNA YM2608 FM) | 640 × 400 | Built (55,016 B) |
| 23 | [SID & Raster](SIDRaster/) | Commodore 64 (VIC-II 16-color palette · border sprites · SID 6581) | 320 × 200 | Built (42,720 B) |
| 24 | [Oscilloscope](Oscilloscope/) | Vectrex / XY Phosphor Monitor (pure vectors + XY audio Lissajous) | 320 × 240 XY | Built (42,720 B) |

### Cinematic & experimental shorts (25–30)

| ID | Demo | Signature Technique | Concept | Status |
| --- | --- | --- | --- | --- |
| 25 | [Glassworks](Glassworks/) | Spectral refraction & real caustics | Molten glass blown and cooled into crystal casting caustics across dark wood. | Built (38,400 B) |
| 26 | [Mangue](Mangue/) | Brackish water, aerial roots & dusk fog | Rising tide in a Brazilian mangrove at sunset with heron and crabs. | Built (38,376 B) |
| 27 | [Solaris](Solaris/) | Architectural volumetric light timelapse | Brutalist desert monolith acting as a living sundial from dawn to night. | Built (42,464 B) |
| 28 | [Kintsugi](Kintsugi/) | Rigid fracture & liquid gold veins | Black ceramic bowl shatters in slow motion and mends midair in glowing gold. | Built (54,760 B) |
| 29 | [Thermocline](Thermocline/) | Volumetric cloud raymarching & lightning | Flight up through an oceanic supercell into the quiet stratosphere. | Built (50,640 B) |
| 30 | [Infinite Press](InfinitePress/) | Swiss graphic design & kinetic typography | Grids, circles and primary colors dancing to synthesized acoustic jazz drums. | Built (46,520 B) |


## Season 3 · Animes & Cartoons

Night Shift is playable. Shorts 32–37 are planned. Each tells a complete story without dialogue. Original
characters, backgrounds, lettering, effects and scores are generated from code.
The native x86-64 ELF and its standalone web edition must each fit in 65,536 bytes.

### 31 · [Night Shift](NightShift/) · 1920s rubber hose · 64 s

A lamplighter on stilts lights a row of streetlamps. His shadow keeps blowing
them out. He folds the shadow into a ladder to reach the moon, then hands it
the match. The shadow lights the stars, one piano note at a time.

Start with eight seconds on a single locked shot. The lamplighter takes two
steps, stops and turns. The shadow takes a third step. Hold the silence before
the double take. Plant the feet, let the knees buckle and have the hat arrive
two drawings late. Use black ink, cream stock, iris wipes and a ragtime piano
with just enough mechanical drift to feel played.

### 32 · The Last Drop · 1940s painted cels · 72 s

A thimble-sized gardener carries a dewdrop across a sleeping garden to a wilted
flower. Each footfall shakes a miniature upside-down landscape inside the drop.
At sunrise the drop evaporates. A cloud hardly larger than the flower rains on it.

Paint the garden once per shot from layered leaf silhouettes and stippled washes.
Refract the background through the wobbling drop. Let a celesta figure climb
through the woodwinds as the vapor rises.

### 33 · Off the Record · Orchestral chase comedy · 64 s

A concert-hall moth chases a bright white note that escapes a conductor's score.
The five staff lines become a trampoline, a slingshot and finally the bars of a
cage. The moth slips through. The conductor is trapped inside, still conducting.

Write the orchestral hits first. Animate anticipation on held poses, cross the
screen in a single elongated smear and cut to a very small, very distant impact.
Give the moth a bassoon and the conductor a frantic piccolo.

### 34 · Apartment 6B · 1960s graphic animation · 60 s

A sleepless tenant follows a dripping sound through six impossible apartments.
The camera pulls back to reveal a city shaped like a coffee maker. One last
drop falls into the tenant's cup just as the alarm rings.

Use flat gouache shapes, offset outlines and a restricted palette. Animate only
the eyes, fingers or a single prop during long holds. The drip sets the tempo
for brushed drums, muted trumpet and upright bass.

### 35 · Signal Blue · 1980s Japanese cel animation · 72 s

A coastal radio operator hears a distress call from a lighthouse demolished
years ago. Racing the tide on a motorbike, she aims her headlamp through the
surviving lens. A fleet of ghost fishing boats finds its way home.

Build the visor close-up first. A sweep of light reveals her eyes, the reflection
of the road and a convoy of lights out at sea. Cut between detailed painted
backgrounds, hard two-tone shadows and fast streaks of reflected neon. FM bass,
gated snare and a soaring analog lead give way to a lone radio tone.

### 36 · Rain Check · Contemporary Japanese animation · 72 s

Two strangers at opposite ends of a tram shelter silently inch their umbrellas
toward a stray dog in the rain. Their hands almost touch. The tram leaves
without them. In the reflection of a puddle, three figures walk home together.

Spend the drawing budget on hands, weight shifts, glances and the dog's wet
fur. Keep the camera close. Animate rain, refracted lights and passing traffic
at display rate around sparse character drawings. Score the final walk with
felt piano and a quiet string quartet.

### 37 · Cordel de Vento · Brazilian woodcut animation · 64 s

A gust tears a paper bird from a cordel booklet at a market. It flies across
successive printed pages, carrying ink from a black storm cloud to a dry
riverbed. A blue river runs through every booklet hanging on the line.

Carve the silhouettes with directional hatching. Change the cuts on each new
drawing, keeping the paper grain fixed. Reserve the only colored ink for the
river. A rabeca answers the bird over a syncopated zabumba.

### Original production test

Prototype Night Shift before committing to a shared renderer. Encode curved
outlines as short chains of quadratic segments, mirror paired limbs and store
poses as quantized offsets from a rest drawing. Allow replacement drawings for
hands, eyes, profiles and extreme poses. Drive timing from the score clock.
Expose drawings for one, two or three frames at 24 fps while presenting at
60 Hz. Check the timing at 30 Hz too.

| Initial allocation per edition | KiB |
| --- | ---: |
| Player, drawing primitives and compositing | 14 |
| Character shapes and replacement drawings | 14 |
| Poses, timing and camera | 9 |
| Backgrounds and effects | 9 |
| Synthesizer and score | 14 |
| Reserve | 4 |

Measure the actual ELF and HTML independently after the first shot. Watch it
muted at thumbnail size. The extra footstep and the lamplighter's reaction
must read clearly before adding film wear, music or a second scene.
