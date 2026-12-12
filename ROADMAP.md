# 64kb · Demo plans

All seven entries in the [collection](README.md) are implemented.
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

**Built** · [Player and source](Sertao/) · 55,080 bytes on the reference toolchain.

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
