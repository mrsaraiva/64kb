# 11 · AFTER HOURS

![The car races past the dragon and the robot drummer](docs/party.png)

**46,816 bytes** on the reference build · 80 seconds · 60 fps · Linux x86-64

The owner lowers the grille, the clock strikes midnight and the arcade
comes back to life. A sports car escapes from Turbo, a robot takes a
drum solo and a dragon turns up with a table tennis paddle. At six
in the morning there's just one extra token on the floor.

## Build and play

Run `make`, then `make run` from this directory. The player loops in a
1280 × 720 window. Press **C** to switch between Pixel Perfect and CRT.
Any other key quits.

Build with NASM, GNU Make, GNU ld and glibc. Playback needs SDL2 and
an EGL device supporting OpenGL 4.5. On Ubuntu install `nasm make binutils
libc6-dev libsdl2-2.0-0 libegl1 libgl1` and the appropriate graphics driver.

![The owner walks through the arcade at closing time](docs/closing.png)

## Running order

| Time | Look for |
| --- | --- |
| 00:00 | A key ring, the grille and three animated cabinet displays |
| 00:08 | Midnight and the first token |
| 00:14 | Number seven takes the floor |
| 00:24 | The robot's drum break |
| 00:38 | A dragon leaves Flare for a 20-shot rally |
| 00:54 | All three characters share the floor |
| 01:06 | The clock reaches six and the characters return to their games |
| 01:10 | Light through the blinds falls across a spinning token |

![Turbo on the reflective tiles](docs/turbo.png)

## The arcade

[The scene shader](src/shade.frag) draws on a 320 × 224 grid with five
bits per colour channel. The display style takes cues from Neo Geo
arcades. This is a PC demo. The miniature highway, equalizer and
platform scene run as animated attract screens. Look at the screens
when the characters leave them.

The renderer builds sprites from overlapping shapes, with moving joints,
spinning wheel spokes and articulated drumsticks. The dragon follows
the ball with its eyes, folds its wing and extends its elbow into the
return. The feet and tail follow the hips during the dance. It draws the cabinets
again below the floor line with compressed, displaced coordinates to
simulate reflections. A separate [display pass](src/finish.frag) copies
pixels at integer scale or adds glass curvature, phosphor stripes,
scanlines, bloom and a fraction of the previous frame.

![The robot takes a drum solo](docs/beats.png)

## Last Credit

The [score](src/song.inc) runs at 120 bpm. The [NASM synthesizer](src/score.asm)
uses two-operator FM for electric piano, bass and brass. A rapidly falling
modulation index gives the bass its sharp attack. A falling oscillator
drives the kick, while the snare and hi-hat use synthesized noise.
A delayed stereo repeat sits behind the pitched instruments.

The rally starts at 40 seconds. Each trip across the table takes eight
sixteenth notes, then four after the tempo of the rally doubles. The
bounce lands three quarters of the way across. The tests compare the
full mix with the isolated music to check all 40 impact cues.

![The dragon and robot playing table tennis](docs/rally.png)

## Export and verification

| Command | Result |
| --- | --- |
| `make check` | Python 3 checks size, stereo, impact timing, scene changes, fades, frame bounds, scaling and CRT output. |
| `make package` | Zip the executable, source, docs and MIT license in `dist/afterhours-linux-x86_64.zip`. |
| `make movie` | 720p60 preview |
| `make uhd` | Pixel Perfect and CRT editions in 4K60 |

FFmpeg uses libx264 and AAC by default. Set `NVENC=1` for h264_nvenc
or `OUT=/path/to/folder` to export outside `dist/`. Pixel Perfect centres
the image at 3× (960 × 672) or 9× (2880 × 2016). Black margins preserve
the pixel shape. For exact pixels use the raw output before H.264 encoding.

Supply a frame number from 0 to 4799 or `video` for all frames. The
optional second argument selects `4k` or `crt`. Output is top-down BGRA.
Audio is 48 kHz interleaved float32 little-endian stereo. Use `music`
for the instrumental and `audio` for the full mix.

```sh
build/afterhours 3500 4k | ffmpeg -f rawvideo -pix_fmt bgra -s 3840x2160 -i - -frames:v 1 party.png
build/afterhours music | ffmpeg -f f32le -ar 48000 -ac 2 -i - -c:a pcm_s24le Last-Credit.wav
```

![A token in the morning light](docs/token.png)

[Series plans](../ROADMAP.md) · [Collection](../README.md) · [MIT license](../LICENSE)
