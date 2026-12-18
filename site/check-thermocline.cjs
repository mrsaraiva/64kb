// Check the actual packed player before deploying with the runner's compiler.
const fs = require("node:fs");
const zlib = require("node:zlib");
const assert = require("node:assert/strict");
const html = fs.readFileSync(__dirname + "/dist/Thermocline.html", "utf8");
const packed = Buffer.from(html.match(/atob\('([^']+)'/)[1], "base64");
const source = zlib.gunzipSync(packed).toString();
const wasm = Buffer.from(source.match(/atob\("(AGFzb[^"]+)"/)[1], "base64");
const synth = new WebAssembly.Instance(new WebAssembly.Module(wasm), {
  env: { sin: Math.sin, cos: Math.cos },
}).exports;
const start = synth.render();
const pcm = new Float32Array(synth.memory.buffer, start, 48000 * 72 * 2);
assert(pcm.every(Number.isFinite) && pcm.some((v) => Math.abs(v) > 0.1));
