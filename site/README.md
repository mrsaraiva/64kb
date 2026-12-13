# 64kb.app

Static browser gallery for Nocturne, The Floating Kingdom, Memory Card,
Redline, After Hours and Pocket Universe.

## Build and preview

From this directory, use Python 3.10+, NASM, Clang with the wasm32 target
and wasm-ld on Linux.

```sh
python3 build.py
python3 -m http.server 6478 --bind 127.0.0.1 --directory dist
```

Open [the gallery](http://127.0.0.1:6478/) or open `dist/index.html`
directly. Only the contents of `dist/` need serving. The source ZIP in
the gallery includes the files required to rebuild this site.

## Budget and playback

The build rejects any standalone HTML player larger than 65,536 bytes
before compression. The gallery, native screenshots and source ZIP are
separate. Each player works offline and contains its own controls, two
WebGL 2 passes, base64 WebAssembly synth and score. WebGPU is outside
this prototype.

The build adapts the six demos' GLSL to GLSL ES 3.00, assembles each
song table with NASM and reads instrument parameters from the native score.
The synth is a C port compiled to WebAssembly. The browser generates
the entire stereo track in memory at 48 kHz. The Web Audio clock selects
the frame on a 60 Hz timeline. Slower devices skip frames. CRT mode also
renders the preceding frame for phosphor persistence.

Click Play inside the player if the browser blocks automatic sound.
Close the gallery player with Escape or the close button.

## Optional verification

With Node.js 22, Playwright Core and Chromium installed, run
`CHROME=/path/to/chromium node test.cjs`. The test uses Chromium's
software WebGL implementation offline. It exercises the gallery and
standalone files, checks pixel data, playback controls and byte counts,
and hashes all six WASM soundtracks against native reference output.
