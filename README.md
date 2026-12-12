# 64kb

A collection of executable demos by [Marcos Saraiva](https://x.com/msaraivaf).
Each player has **65,536 bytes** to generate its pictures and sound.

## 01 · [PERIHELION](Perihelion/)

[![PERIHELION — a ringed planet above a glacial fjord. Watch the 4K capture on X.](Perihelion/docs/cover.jpg)](https://x.com/msaraivaf/status/2131577197903143358)

**65,528 bytes** · 32 seconds · 8 shots · x86-64 assembly · Linux

Fly through a debris field, follow a survey ship past a ringed planet and
watch a mechanical sun rise over the ice. The CPU traces the scene sixteen
rays at a time and synthesizes the stereo score from scratch.

[Watch in 4K on X](https://x.com/msaraivaf/status/2131577197903143358) ·
[Build and run](Perihelion/#build-and-run) ·
[Explore the source](Perihelion/src/)

## 02 · [CARILLON](Carillon/)

[![Three lanes of brass bells and gears in a clockwork cathedral](Carillon/docs/nave.jpg)](Carillon/)

**42,776 bytes** · 48 seconds · 101 strikes · x86-64 assembly and GLSL · Linux

Follow a brass bead through a cathedral that plays its own score. Every note
sets the position of a bell, the timing of a bounce and the glow of a pane
of glass. One executable handles live playback and native 4K60 export.

[Build and run](Carillon/#build-and-play) · [Explore the source](Carillon/src/)

## 06 · [PALIMPSEST](Palimpsest/)

[![A red train crosses a changing city in a three-color woodcut](Palimpsest/docs/railway.jpg)](Palimpsest/)

**46,872 bytes** · 64 seconds · 1,000 years · x86-64 assembly and GLSL · Linux

A white line cuts through a block of wood. It becomes a river, then a
crossing, then the heart of a city. Watch the same hillside through a
millennium of building, flooding and rebuilding.

[Build and run](Palimpsest/#build-and-play) · [Explore the source](Palimpsest/src/)

## 07 · [SERTÃO](Sertao/)

[![A hawkmoth at a mandacaru flower in the moonlight](Sertao/docs/flower.jpg)](Sertao/)

**55,080 bytes** · 80 seconds · x86-64 assembly and GLSL · Linux

A night on a small farm in Ceará. The last sunlight leaves the reservoir,
the stars turn, and a hawkmoth finds a mandacaru flower. Dawn returns
to the same low waterline.

[Build and run](Sertao/#build-and-play) · [Explore the source](Sertao/src/)

## Coming next

The [roadmap](ROADMAP.md) keeps the original numbering. Entries 03–05 explore
a deep-sea encounter, a train between two cities and a folding paper tiger.

## What counts toward 64 KiB?

The limit applies to each complete executable on disk, including its headers,
code, constants and embedded data. Demos generate their visuals and music at
runtime. They load no external art, fonts, models or samples.

Each entry lists its system libraries and hardware requirements. System
libraries, working memory, screenshots and video captures sit outside the
size budget.

## Working with the collection

Each demo lives in its own directory. Start with its README for dependencies,
playback controls and export options. To build one entry from the repository
root, run `make -C Perihelion`.

| Root command | Scope |
| --- | --- |
| `make` | Build each demo's default player. |
| `make check` | Check executable sizes and run smoke tests on compatible CPUs. |
| `make package` | Create release archives in each demo's `dist/` directory. |
| `make clean` | Remove compiled players and objects. Keep exported media and archives. |

The root Makefile discovers immediate subdirectories with a Makefile. Each
entry controls its own toolchain and implements the four targets above.

## License

[MIT](LICENSE) © 2026 Marcos Saraiva
