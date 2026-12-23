# 64kb kit

Build-time tools for shader compression. Each demo carries its own copy in
`<Demo>/tools/kit/`, so it still builds alone. Python's standard library and
NASM are enough. Nothing here ships as a runtime dependency.

| File | Purpose |
| --- | --- |
| `pack.py` | GLSL minifier, name shortener, CM encoder and HTML packers |
| `cm.asm` | Native decoder, about 900 bytes |
| `unpack.js` | Browser decoder for `cm_page()` |
| `sync.py` | Copies the three files above into a demo |

```sh
python3 site/kit/sync.py MyDemo           # copy or update
python3 site/kit/sync.py --check MyDemo   # exit 1 if the copy was edited
```

Commit the copy. Older demos can stay on the version they shipped with.

## Native

```make
LDFLAGS := -s -z noexecstack -z noseparate-code -z norelro -z nosectionheader ...

build/shaders_gen.inc: $(SHADERS) tools/kit/pack.py
	python3 tools/kit/pack.py --shorten $@ SHADER_VERT shaders/quad.vert SHADER_FRAG shaders/scene.frag
```

Assemble with `-Ibuild/ -Itools/kit/`. After `BITS 64` and `default rel`,
include `shaders_gen.inc`. Call `cm_unpack` once, before the first SDL, EGL
or GL call. Each symbol then points to a NUL-terminated source. The link must
be non-PIE. Decoding takes about 10 ms and touches 17 MB of memory.

`--shorten` renames what the shaders declare and trims literals. Uniforms keep
their names. Stage inputs and outputs change together, so pass every stage in
the same call. A name the host looks up must be a uniform. Compare reference
frames after enabling it.

`pack.py` decodes each stream before writing it. The build fails on a mismatch.

## Web

Load the demo's copy by path from `web/web.py`, as
[Thermocline](../../Thermocline/web/web.py) does.

- `gzip_page(html, title)` is the default. It opens fastest.
- `cm_page(html, title)` is about 20% smaller and needs no DecompressionStream.
  Thermocline took 0.77 s to open instead of 0.16 s with a 6× slower CPU.
  Use it only when gzip exceeds the limit.

## Two editions

Export `build_renderer_webgpu(root, work)` next to `build_renderer` and set
`"webgpu": true` in `catalog.json`. The build writes `<Demo>.html` for WebGL 2
and `<Demo>.webgpu.html` for WebGPU. Each has its own 65,536-byte limit.
The gallery opens the WebGPU file when the browser has a hardware adapter.

The build defines `useWebGL2(reason)` in the WebGPU page. Call it when the
device cannot start or is lost.

Set `WASM_FLAGS = ("-Oz",)` in the plugin to build a smaller synth. Check that
its PCM hash stays the same.
