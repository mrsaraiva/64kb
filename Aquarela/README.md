# 10 · AQUARELA

![A girl flies a kite over Guanabara Bay](docs/rio.png)

**46,824 bytes** on the reference build · 96 seconds · 60 fps · Linux x86-64

On a rooftop in Rio a girl loses her kite. A boy finds it on the northeastern
coast the next morning. Between them, the wind carries a little square of
coloured paper across Brazil.

| Time | Place | Look for |
| --- | --- | --- |
| 00:00 | Rio de Janeiro | Pencil marks fill with colour. A cable car climbs Sugarloaf as the line snaps. |
| 00:15 | Minas Gerais | Twin bell towers above the terracotta roofs. |
| 00:27 | Cerrado | Yellow ipê petals caught in the same wind as the kite. |
| 00:39 | Pantanal | A flock overhead and pink waders in the shallows. |
| 00:51 | Amazon | Macaws, palms and floating lily pads at dusk. |
| 01:04 | Lençóis Maranhenses | A meteor above moonlit dunes and turquoise lagoons. |
| 01:19 | Northeastern coast | The tide comes in. The boy picks up the kite. |

![An ipê in full bloom](docs/cerrado.png)

## Build and play

Use NASM, GNU Make, GNU ld, glibc, SDL2 and an EGL device with OpenGL 4.5.
On Ubuntu install `nasm binutils make libc6-dev libsdl2-2.0-0 libegl1 libgl1`
and the appropriate graphics driver. Run these commands in this directory.

```sh
make
make run
```

Playback loops in a 1280 × 720 window. Press **C** to switch between
Pixel Perfect and CRT. Any other key closes the player.

- `make check` uses Python 3 to check the score, selected frames, the two
  integer scales, CRT output, frame bounds and the size limit.
- `make package` uses zip to bundle the player, source, documentation
  and MIT license in `dist/aquarela-linux-x86_64.zip`.
- `make movie` writes a 720p60 preview. `make uhd` writes both 4K60 editions.
  These need FFmpeg with libx264 and AAC. Set `NVENC=1` for h264_nvenc
  or `OUT=/path/to/folder` to change the output directory from `dist/`.

![Wading birds at sunset](docs/pantanal.png)

## Inside the player

[The scene shader](src/shade.frag) draws directly into a 320 × 224 buffer,
with a 5-bit ramp per colour channel and ordered dithering. The hillside
is built in scrolling rows of houses. The fields use a rotated ground plane
with a different scale on every scanline. The kite and its fourteen tail
segments share a coordinate system across all seven regions.

[The display pass](src/finish.frag) either copies exact texels at integer
scale or simulates a curved CRT with scanlines, a phosphor mask, bloom and
17% of the previous frame. A single CRT still also evaluates the preceding
frame so seeking works without a playback history. At 3840 × 2160, the
Pixel Perfect image occupies the central 2880 × 2016 pixels. The black
margins preserve the aspect ratio. Video encoding uses lossy H.264 4:2:0.
Use the raw output for exact pixels. The design takes inspiration from
16-bit consoles and runs on a contemporary PC.

[Vento de Papel](src/part.inc) is an original 48-bar score. The NASM
[synthesizer](src/score.asm) uses fractional delay lines for the guitar,
oscillators for the electric piano, flute, bass and drums, and filtered
noise for the shaker, wind and surf. The executable loads no external
images, samples or typefaces.

![A shooting star over Lençóis Maranhenses](docs/lencois.png)

## Raw output

Replace the frame number (0–5759) with `video` to stream all 5,760 frames.
The optional second argument is `4k` or `crt`. Frame data is top-down BGRA.
Both audio modes produce 48 kHz stereo interleaved float32 little endian.
Use `audio` for the complete mix or `music` for the instrumental track.

```sh
build/aquarela 4330 4k | ffmpeg -f rawvideo -pix_fmt bgra -s 3840x2160 -i - -frames:v 1 dunes.png
build/aquarela music | ffmpeg -f f32le -ar 48000 -ac 2 -i - -c:a pcm_s24le Vento-de-Papel.wav
```

[Series plans](../ROADMAP.md) · [Collection](../README.md) · [MIT license](../LICENSE)
