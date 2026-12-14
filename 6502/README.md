# 16 · 6502

![The MOS 6502 silicon die inside the cartridge](docs/die.png)

**55,000 bytes** on the reference build · 64 seconds · 60 fps · Linux x86-64

A journey inside a Nintendo Entertainment System / Famicom cartridge and its
MOS 6502 (Ricoh RP2A03 + RP2C02 PPU) silicon die. Copper traces unfold into a
nocturnal circuit-city crossed by byte-bridges, rise into the four register
castles (`A`, `X`, `Y`, `PC`), and open onto a multi-band MMC3 IRQ raster-split
horizon pulsing in sync with a driving 2A03 chiptune fugue.

## Build and play

From this directory, run `make` and then `make run`. The player loops in a
1280 × 720 window. Press **C** to switch between Pixel Perfect and CRT. Press
any other key to quit.

Build with NASM, GNU Make, GNU ld and glibc. Playback needs SDL2 and an EGL
device with OpenGL 4.5. On Ubuntu install `nasm make binutils libc6-dev
libsdl2-2.0-0 libegl1 libgl1` and a graphics driver.

![Nocturnal circuit-city and Byte-Bridge viaduct](docs/bus.png)

## The 64-second sequence

| Time | Act |
| --- | --- |
| 00:00 | Cartridge cutaway & MOS 6502 DIP-40 silicon die (`PLA`, `ALU`, `REG`, `CLK`) |
| 00:16 | Nocturnal circuit-city & multi-band parallax Byte-Bridge viaduct |
| 00:32 | The four Register Castles (`A`, `X`, `Y`, `PC`) & wavy silicon moat |
| 00:48 | Multi-band MMC3 IRQ raster-split horizon, Famicom sun & 6502 starfighters |

[The PPU renderer](src/shade.frag) draws a native 256 × 240 frame using only
the canonical 54-color Ricoh 2C02 NES master palette (including authentic
4-step 2C02 brightness-shift fades to pure black at frames 0 and 3839).
Background layers strictly obey the NES 16 × 16 attribute-cell rule (1 universal
background color plus 3 colors from 1 of 4 sub-palettes per 16 × 16 block),
composed from 8 × 8 tiles, CHR bank-switching animation, Sprite-0 / MMC3 IRQ
horizontal raster splits, an 8 × 8 bitmap font, and OAM-style sprites. A
separate [display pass](src/finish.frag) performs exact integer scaling (3×
for 720p, 9× for 4K Pixel Perfect) or simulates CRT curvature, aperture grille
phosphors, scanlines, bloom and 1-frame persistence.

![The four Register Castles reflected in the silicon moat](docs/registers.png)

[Fugue in 6502](src/song.inc) is an original 32-bar baroque-cyberpunk chiptune
rendered at 48 kHz stereo by the [Ricoh 2A03 NASM synthesizer](src/score.asm).
Two pulse oscillators switch dynamically between 12.5%, 25% and 50% duty cycles
across the four acts; a 4-bit quantized 32-step triangle drives the bass; a
15-bit LFSR supplies normal and short-mode metallic noise percussion; and a
7-bit quantized DPCM-style pitch-swept channel adds kick/bass accents in the
full `audio` mix. No emulator, external artwork, fonts or recordings are
required.

## Export and verification

| Command | Result |
| --- | --- |
| `make check` | Python 3 checks size (≤ 65,536 bytes), 2A03 stereo audio, DPCM vs music-only difference, 2C02 54-color palette fidelity, transitions, fades, integer scaling and CRT mode. |
| `make package` | Zip the executable, source, docs and MIT license in `dist/6502-linux-x86_64.zip`. |
| `make movie` | 720p60 preview |
| `make uhd` | 4K60 Pixel Perfect and CRT editions |

FFmpeg uses libx264 and AAC by default. Set `NVENC=1` for h264_nvenc and
`OUT=/path/to/directory` to export outside `dist/`. Pixel Perfect centres the
256 × 240 image at 3× (768 × 720) or 9× (2304 × 2160) with black pillarboxes.

![Multi-band raster-split horizon finale](docs/horizon.png)

The player streams top-down BGRA to stdout. Supply a frame index from 0 to 3839
or `video` for all frames. The optional second argument selects `4k` or `crt`.
Both audio modes write interleaved little-endian float32 stereo (`music` for
the 4-channel 2A03 chiptune or `audio` for the full mix with DPCM accents).

```sh
build/6502 3360 4k | ffmpeg -f rawvideo -pix_fmt bgra -s 3840x2160 -i - -frames:v 1 horizon.png
build/6502 music | ffmpeg -f f32le -ar 48000 -ac 2 -i - -c:a pcm_s24le Fugue6502.wav
```

[Series plans](../ROADMAP.md) · [Collection](../README.md) · [MIT license](../LICENSE)
