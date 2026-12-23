# 64kb.app

[Play the gallery](https://64kb.msaraiva.org/) or download a standalone HTML player.
The collection includes Perihelion, Sertão, Aquarela, The Last Lighthouse, Carillon, Palimpsest,
Hadal, Last Train, Paper Tiger, Nocturne, The Floating
Kingdom, Memory Card, Redline, After Hours and Pocket Universe.

## Layout

Shared web infrastructure lives under `site/`:

- `site/gallery/` — gallery shell (`index.html`, `player.html`, `style.css`, `gallery.js`)
- `site/engines/` — shared WebGL 2 / WASM engines (`pixel.js`, `audio.c`, `film.js`, `film.c`, `film.py`)
- `site/kit/` — [shader compression and packaging tools](kit/README.md) that demos copy into `tools/kit/`
- `site/build.py` & `site/catalog.json` — static site and player builder

Twelve demos compile straight from their native `<Demo>/src/` using the shared engines.
Demo-specific web overrides live alongside each demo's native source:

- `Perihelion/web/` — AVX-512 to GLSL ES translator (`perihelion.py`, `orbit.c`, `orbit.glsl`, `orbit.js`)
- `Sertao/web/` — oblique GI renderer (`sertao.js`), `terra.h` and *Terra de Dentro* score (`terra/`)
- `LastLighthouse/web/` — 4-channel chiptune WASM synth (`lighthouse.c`)

## Build and preview

From this directory, use Python 3.10+, NASM, Clang with the wasm32 target
and wasm-ld on Linux. Install cwebp for the gallery artwork.

```sh
python3 build.py
python3 -m http.server 6478 --bind 127.0.0.1 --directory dist
```

Open [the gallery](http://127.0.0.1:6478/) or open `dist/index.html`
directly. Only the contents of `dist/` need serving. The source ZIP in
the gallery includes the files required to rebuild this site and every native player.

## Budget and playback

The build rejects any standalone HTML player larger than 65,536 bytes
before HTTP compression. The gallery, native screenshots and source ZIP are
separate. Each player works offline and contains its own controls, a
WebGL 2 renderer, WebAssembly synth and score. [Thermocline](../Thermocline/)
also has a WebGPU edition in `Thermocline.webgpu.html`, with its own limit.
The gallery opens it when the browser has a hardware WebGPU adapter and
otherwise opens `Thermocline.html`. An inline loader unpacks both files with
DecompressionStream. Append `?eco` to reduce the cloud resolution.

The build adapts the native GLSL to GLSL ES 3.00, assembles each
song table with NASM and reads instrument parameters from the native score.
The synth is a C port compiled to WebAssembly. The browser generates
the entire stereo track in memory at 48 kHz. The player anchors the 60 Hz timeline
to Web Audio at playback and after each seek. Animation timestamps drive
frame selection between anchors, avoiding duplicate frames from the
block timing of Web Audio. If the clocks diverge by more than one frame,
the player resynchronizes to audio. Slower devices skip frames. CRT mode also
renders the preceding frame for phosphor persistence.

The eight pixel art demos default to 3× output from their original grids.
Aquarela uses the film synthesizer with a separate keyboard voice, bird
calls and surf. The Last Lighthouse uses two pulse voices, a triangle
wave and filtered noise. Thunder follows each flash by 250 ms.
The Last Lighthouse contains lightning flashes at 3, 12, 24, 36 and 38 seconds.

Six cinematic demos default to a 1280 × 720 single-sample path.
The renderer draws the native mesh batches and filters detail through a mipmap
chain. It uses half-float color where available and falls back to RGBA8.
Carillon sends its signed note table to both the synthesizer and the shaders.
Its beads strike on the same clock as the bell attacks. Palimpsest uses
depth discontinuities for the ink outlines. Toggle Paper to isolate the
print from the paper grain. Both demos reuse indexed grid vertices.
Hadal adds light from translucent particles. Paper Tiger renders a 2048²
shadow map. Last Train distorts the scene through moving rain on glass.
The player waits for a GPU fence before scheduling another animation frame.
The film synth includes the sound effects, instrument spectra, plucked
strings and four feedback delays from the native scores.

### Perihelion

The original renders sixteen rays per AVX-512 vector. During the build,
`perihelion.py` runs the NASM preprocessor on the scene, maps its math
and masks to scalar GLSL ES, and reconstructs the control flow for all
eight camera shots. The translation targets this particular program.
Changes to its jumps or register conventions need a corresponding review.

The GPU traces two rays per pixel at every resolution. The survey vessel uses
617 instanced boxes from the assembly model, with four depth samples
per pixel for contact shading through 1080p. Higher resolutions use one
depth sample per pixel to limit GPU memory use. Separate passes draw the belt, integrate
light shafts, filter three bloom radii and composite the orbiting sparks.
The player uses DecompressionStream to unpack its shaders and geometry.
Floating-point render targets preserve bright highlights and signed depth.

The WASM synth reproduces the native reciprocal and reciprocal square
root instructions with piecewise linear tables for the score's input
range. The regression test hashes all 32 seconds of stereo PCM and
samples a frame from every shot. GPU arithmetic and rasterization can
produce small visual differences from the CPU render.

### Sertão

The web edition plays *Terra de Dentro*. Its three score files live in
`Sertao/web/terra/` (preserved from commit `39f2acb`), so the build works even on
shallow clones or downloaded source archives without full Git history. The browser uses DecompressionStream
to unpack five embedded GLSL sources. Their compressed bytes, the decoder
setup and the entire WASM synthesizer count toward the HTML limit.

A startup pass generates a 2048² material texture. The shadow map updates
every frame. During playback the renderer reuses an oblique light map for
up to four adjacent frames and switches mesh sets for the flower close-up
from 45 to 65 seconds. It then resolves depth of field, contact shading,
bloom, film grain and the hand-drawn title. Hardware WebGL 2 is recommended.
Software rendering can take several seconds per frame.

Open `Sertao.html?eco` to test lighter landscape meshes and simplified
shadow and indirect lighting geometry. This preserves the selected
resolution and the flower close-up meshes. Eco uses a 512 × 512 indirect light
map with 12 samples per gather and allows two frames in flight.
The normal path uses a 1024 × 1024 map, 32 samples and one frame in flight.
Eco refreshes the light map every
four rendered frames or after 300 ms of animation time, whichever comes
first. Scrubbing and lighting transitions force an update.

Use `Sertao.html?profile` or `Sertao.html?eco&profile` for asynchronous
GPU timings in milliseconds. The header samples one frame about twice
per second. GI shows “skip” when that frame reuses the light map. Timing
requires EXT_disjoint_timer_query_webgl2. The player sends no telemetry.

## Controls

Click Play inside the player if the browser blocks automatic sound.
Fullscreen fits the entire frame to the display while preserving its
aspect ratio. The controls overlay the image and fade during playback.
Move the pointer or press a key to reveal them. Escape exits fullscreen.

The resolution menu changes rendering without restarting playback.
Cinematic players offer 540p, 720p, 1080p, 1440p and 2160p (4K), subject
to GPU limits. Pixel art players offer 1×, 2×, 3×, 4×, 6× and 8× output.
These factors apply to the final pass, including the optional CRT effect.
The underlying pixel grid remains fixed. Fullscreen keeps the selected
resolution, so a slower GPU can fill a high-resolution display at 720p.

## Optional verification

With Node.js 22, Playwright Core and Chromium installed, run
`CHROME=/path/to/chromium node test.cjs`. The test defaults to offline
software WebGL. Set `GPU=1` for Chromium on a Vulkan-capable Linux host. It exercises the gallery and
standalone files, checks pixel data, playback controls and byte counts,
and hashes the WASM soundtracks against native reference output.
Set `DEMOS=Sertao,Kintsugi` to test only those players. Without a GPU, the
heaviest ones take about six minutes each.
Set `SITE_URL=https://64kb.msaraiva.org/` to run the browser checks
against the deployed gallery using the local build for reference.
