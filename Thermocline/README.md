# THERMOCLINE

A 64 KiB Linux x86-64 procedural cinematic demo depicting an aerial ascent from a storm-tossed ocean through a towering volumetric supercell into the quiet stratosphere.

## Overview (72s · 4,320 frames @ 60 fps)
- **Act I (`0–18s`) — Dark Ocean & Gathering Wall**: Fast low-altitude flight over choppy multi-scale storm waves toward a brooding slate-blue supercell wall cloud backlit by a low golden-coral sunset, with slanted rain curtains sweeping across the horizon.
- **Act II (`18–36s`) — Into the Updraft**: Banking climb along swirling volumetric cumulus towers sculpted with 3D Perlin-Worley / Worley FBM noise, dual-lobe Henyey-Greenstein forward scattering, and multi-octave Beer-Powder silver linings.
- **Act III (`36–54s`) — The Electric Heart**: Entering the storm's dark anvil cathedral where analytical multi-forked lightning arcs illuminate translucent cloud vaults from within in electric violet-cyan bursts.
- **Act IV (`54–72s`) — Stratospheric Calm & Title**: Breaking through the overshooting anvil dome above an endless sunlit/moonlit sea of cloud tops beneath Earth's curved Rayleigh/Ozone blue limb and a 2D-cubemap starry sky, framed by procedural SDF `"THERMOCLINE"` typography.

## CLI Contract
```text
./build/thermocline                 Live 1280x720 SDL2 + OpenGL 4.5 playback with 48 kHz stereo audio (Esc/Q to quit)
./build/thermocline <frame>         Render frame 0..4319 headless via EGL (1280x720 RGBA8 top-to-bottom on stdout)
./build/thermocline <frame> 4k      Render frame 0..4319 headless via EGL (3840x2160 RGBA8 top-to-bottom on stdout)
./build/thermocline video [4k]      Stream all 4,320 frames raw RGBA8 to stdout
./build/thermocline audio           Write 72s x 48,000 Hz x 2 ch float32 PCM (score + ocean/wind/thunder SFX) to stdout
./build/thermocline music           Write 72s x 48,000 Hz x 2 ch float32 PCM (pure orchestral/synth score) to stdout
```

## Build & Verification
```sh
make            # Build stripped executable (<= 65,536 bytes)
make run        # Live playback
make check      # Verify size <= 64 KiB, CLI validation, pure black frame 0/4319, determinism, audio != music
make test       # Full check + 4K frame verification
make stills     # Render docs/{ocean,updraft,lightning,stratosphere}.jpg
make movie      # Encode dist/thermocline-720p.mp4
make uhd        # Encode dist/thermocline-4k.mp4
make package    # Bundle dist/thermocline-linux-x86_64.zip
```

## Architecture
- **Host (`src/main.c`, `src/gl_api.h`)**: Compact C11 host with minimal SDL2 ABI declarations, headless EGL surfaceless/pbuffer offscreen context, and a packed OpenGL 4.5 core dynamic loader.
- **Shaders (`shaders/`)**: Startup GLSL compute shader (`noise3d.comp`) generating tileable `128^3` Perlin-Worley and `64^3` detail Worley 3D textures; fullscreen volumetric raymarcher (`thermocline.frag`) with spherical Earth atmosphere, waves, clouds, lightning, and stars; ACES + progressive bloom + SDF title post-pass (`post.frag`). Minified via `tools/pack_shaders.py`.
- **Audio (`src/audio.c`)**: Procedural 48 kHz stereo synthesizer featuring detuned analog-warm orchestral chords (`Dm9 -> Bbmaj7 -> Gm9 -> A7sus4 -> Dmaj9`), FM starlight chimes, stereo FDN reverb, surf/wind/thunder SFX locked to lightning timestamps, DC blocker, and soft limiter.
