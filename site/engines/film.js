const notes = NOTES;
const batches = BATCHES,
  shadow = SHADOW,
  additive = ADDITIVE;
const indexed = INDEXED;
// Compact only the silent bell instances. Retain native IDs for the shaders.
const bells = notes.flatMap((key, i) =>
  key && i % 4 < 3 ? [3 * Math.floor(i / 4) + (i % 4)] : [],
);
const indices = new Map();
if (indexed) {
  for (const [, x, y] of batches) {
    const key = x * 65536 + y;
    if (indices.has(key)) continue;
    const data = new Uint32Array(x * y * 6);
    for (let j = 0; j < x * y; j++) {
      const a = j + Math.floor(j / x),
        b = a + x + 1;
      data.set([a, a + 1, b, b, a + 1, b + 1], 6 * j);
    }
    const buffer = g.createBuffer();
    g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, buffer);
    g.bufferData(g.ELEMENT_ARRAY_BUFFER, data, g.STATIC_DRAW);
    indices.set(key, buffer);
  }
}
const scene = prog(f, geometry),
  post = prog(p);
const uniform = (program, key) => g.getUniformLocation(program, key);
const fb = g.FRAMEBUFFER,
  tex = g.TEXTURE_2D;
const hdr = !!(
  g.getExtension("EXT_color_buffer_float") ||
  g.getExtension("EXT_color_buffer_half_float")
);
const size = 2048;
function target(depth) {
  const target = g.createFramebuffer();
  g.bindFramebuffer(fb, target);
  g.activeTexture(g.TEXTURE0 + (depth ? 0 : 1));
  const texture = g.createTexture();
  g.bindTexture(tex, texture);
  for (const key of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T])
    g.texParameteri(tex, key, g.CLAMP_TO_EDGE);
  g.texParameteri(
    tex,
    g.TEXTURE_MIN_FILTER,
    depth ? g.LINEAR : g.LINEAR_MIPMAP_LINEAR,
  );
  if (depth) {
    g.texStorage2D(tex, 1, g.DEPTH_COMPONENT24, size, size);
    g.texParameteri(tex, g.TEXTURE_COMPARE_MODE, g.COMPARE_REF_TO_TEXTURE);
    g.texParameteri(tex, g.TEXTURE_COMPARE_FUNC, g.LEQUAL);
    g.framebufferTexture2D(fb, g.DEPTH_ATTACHMENT, tex, texture, 0);
    g.drawBuffers([g.NONE]);
    g.readBuffer(g.NONE);
  } else {
    g.texStorage2D(tex, 8, hdr ? g.RGBA16F : g.RGBA8, w, h);
    g.framebufferTexture2D(fb, g.COLOR_ATTACHMENT0, tex, texture, 0);
    const z = g.createTexture();
    g.activeTexture(g.TEXTURE2);
    g.bindTexture(tex, z);
    g.texStorage2D(tex, 1, g.DEPTH_COMPONENT24, w, h);
    g.texParameteri(tex, g.TEXTURE_MIN_FILTER, g.NEAREST);
    g.texParameteri(tex, g.TEXTURE_MAG_FILTER, g.NEAREST);
    for (const key of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T])
      g.texParameteri(tex, key, g.CLAMP_TO_EDGE);
    g.framebufferTexture2D(fb, g.DEPTH_ATTACHMENT, tex, z, 0);
    g.activeTexture(g.TEXTURE1);
  }
  if (g.checkFramebufferStatus(fb) !== g.FRAMEBUFFER_COMPLETE)
    throw Error("Framebuffer unavailable");
  return target;
}
const light = shadow && target(true);
let mainTarget = target(false);
resizeTargets = () => {
  release(mainTarget);
  mainTarget = target(false);
};
function pipeline(program, pass) {
  const res = uniform(program, "res"),
    mesh = uniform(program, "mesh");
  g.useProgram(program);
  g.uniform1i(uniform(program, "pass"), pass);
  if (bells.length) g.uniform1iv(uniform(program, "activeBells[0]"), bells);
  if (notes.length) g.uniform4iv(uniform(program, "score[0]"), notes);
  return (n) => {
    g.useProgram(program);
    g.uniform3i(res, n, w, h);
    g.bindFramebuffer(fb, pass ? mainTarget : light);
    g.viewport(0, 0, pass ? w : size, pass ? h : size);
    g.clear(g.DEPTH_BUFFER_BIT | g.COLOR_BUFFER_BIT);
    for (const [id, x, y, num] of batches) {
      if (!pass && id >= 80) break;
      if (additive && id === 6) {
        g.enable(g.BLEND);
        g.blendFunc(g.ONE, g.ONE);
        g.depthMask(false);
      }
      g.uniform3i(mesh, id, x, y);
      if (indexed) {
        g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, indices.get(x * 65536 + y));
        g.drawElementsInstanced(
          g.TRIANGLES,
          x * y * 6,
          g.UNSIGNED_INT,
          0,
          bells.length && id < 3 ? bells.length : num,
        );
      } else g.drawArraysInstanced(g.TRIANGLES, 0, x * y * 6, num);
    }
    g.disable(g.BLEND);
    g.depthMask(true);
  };
}
// A depth-only program avoids sampling a shadow map while writing it.
const shadowPass =
  shadow && pipeline(prog("#version 300 es\nvoid main(){}", geometry), 0);
const colorPass = pipeline(scene, 1);
g.useProgram(post);
g.uniform1i(uniform(post, "img"), 1);
g.uniform1i(uniform(post, "depth"), 2);
if (notes.length) g.uniform4iv(uniform(post, "score[0]"), notes);
const resolution = uniform(post, "res"),
  bloom = uniform(post, "bloom");
function renderFrame(n) {
  g.enable(g.DEPTH_TEST);
  if (shadow) shadowPass(n);
  colorPass(n);
  g.disable(g.DEPTH_TEST);
  g.bindFramebuffer(fb, null);
  g.generateMipmap(tex);
  g.useProgram(post);
  g.uniform3i(resolution, n, w, h);
  g.uniform1i(bloom, +!tube);
  g.drawArrays(g.TRIANGLES, 0, 3);
  if (pending) g.deleteSync(pending);
  pending = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0);
  g.flush();
}
const effect = crt.textContent.split(" ")[0];
crt.onclick = () => {
  tube = !tube;
  crt.textContent = effect + (tube ? " off" : " on");
  crt.setAttribute("aria-pressed", !tube);
  draw(current);
};

// Keep at most one animation frame queued on slow GPUs. A seek always draws.
let pending;
function ready() {
  return !pending || g.getSyncParameter(pending, g.SYNC_STATUS) === g.SIGNALED;
}
