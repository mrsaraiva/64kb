# Kintsugi — Ceramic Fracture & Liquid Gold

A 64 KiB Linux x86-64 procedural 3D studio film celebrating the Japanese art of *kintsugi*.

## Usage

- `./build/kintsugi` — Live 1280x720 SDL2 + OpenGL 4.5 playback with 48 kHz stereo audio
- `./build/kintsugi <frame>` (`0..4319`) — Render single 1280x720 RGBA8 frame to stdout
- `./build/kintsugi <frame> 4k` — Render single 3840x2160 RGBA8 frame to stdout
- `./build/kintsugi video [4k]` — Stream all 4,320 frames RGBA8 to stdout
- `./build/kintsugi audio` — Output 72s 48 kHz stereo float32 PCM (score + foley) to stdout
- `./build/kintsugi music` — Output 72s 48 kHz stereo float32 PCM (pure score) to stdout
