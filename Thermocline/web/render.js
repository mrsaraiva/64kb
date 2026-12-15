const options = new URLSearchParams(location.search);
const compact = options.has("eco");
let pending, previous;
function ready() {
  const wait = compact ? previous : pending;
  return !wait || g.getSyncParameter(wait, g.SYNC_STATUS) === g.SIGNALED;
}
let renderFrame;
async function loadDemo() {
  play.disabled = seek.disabled = crt.disabled = true;
  stats.textContent = "Preparing…";
  try {
    await prepare();
    play.disabled = seek.disabled = crt.disabled = false;
    stats.textContent = "";
    showCover();
  } catch (err) {
    stats.textContent = "";
    errorText.textContent = err.message;
  }
}
async function prepare() {
  const bytes = Uint8Array.from(atob("PACKED"), (c) => c.charCodeAt(0));
  const raw = new Blob([bytes])
    .stream()
    .pipeThrough(new DecompressionStream("gzip"));
  const [vSrc, noiseSrc, mainRaw, postSrc] = await new Response(raw).json();
  const hdr =
    g.getExtension("EXT_color_buffer_float") ||
    g.getExtension("EXT_color_buffer_half_float");
  const format = hdr ? g.RGBA16F : g.RGBA8;
  const ldr = hdr ? 0 : 1;
  const mainSrc = compact
    ? mainRaw.replace("MAX_STEPS=180", "MAX_STEPS=96")
    : mainRaw;

  const noiseProg = prog(noiseSrc, vSrc),
    mainProg = prog(mainSrc, vSrc),
    postProg = prog(postSrc, vSrc);
  const uniform = (shader, key) => g.getUniformLocation(shader, key);
  g.bindVertexArray(g.createVertexArray());

  const fb = g.FRAMEBUFFER,
    t2 = g.TEXTURE_2D,
    t3 = g.TEXTURE_3D;

  function bake3d(size, mode) {
    const tex = g.createTexture();
    g.activeTexture(g.TEXTURE3);
    g.bindTexture(t3, tex);
    g.texStorage3D(t3, 1, g.RGBA8, size, size, size);
    g.texParameteri(t3, g.TEXTURE_MIN_FILTER, g.LINEAR);
    g.texParameteri(t3, g.TEXTURE_MAG_FILTER, g.LINEAR);
    for (const k of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T, g.TEXTURE_WRAP_R])
      g.texParameteri(t3, k, g.REPEAT);
    g.bindTexture(t3, null);

    const fbo = g.createFramebuffer();
    g.bindFramebuffer(fb, fbo);
    g.viewport(0, 0, size, size);
    g.useProgram(noiseProg);
    g.uniform1i(uniform(noiseProg, "u_mode"), mode);
    const uZ = uniform(noiseProg, "u_z");
    for (let z = 0; z < size; z++) {
      g.framebufferTextureLayer(fb, g.COLOR_ATTACHMENT0, tex, 0, z);
      if (z === 0 && g.checkFramebufferStatus(fb) !== g.FRAMEBUFFER_COMPLETE)
        throw Error("3D framebuffer unavailable");
      g.uniform1i(uZ, z);
      g.drawArrays(g.TRIANGLES, 0, 3);
    }
    g.bindFramebuffer(fb, null);
    g.deleteFramebuffer(fbo);
    return tex;
  }

  const texBase = bake3d(128, 0);
  const texDetail = bake3d(64, 1);
  g.activeTexture(g.TEXTURE0);
  g.bindTexture(t3, texBase);
  g.activeTexture(g.TEXTURE1);
  g.bindTexture(t3, texDetail);

  function makeTarget() {
    const target = g.createFramebuffer();
    g.bindFramebuffer(fb, target);
    const tex = g.createTexture();
    g.activeTexture(g.TEXTURE2);
    g.bindTexture(t2, tex);
    g.texStorage2D(t2, 1, format, w, h);
    g.texParameteri(t2, g.TEXTURE_MIN_FILTER, g.LINEAR);
    g.texParameteri(t2, g.TEXTURE_MAG_FILTER, g.LINEAR);
    g.texParameteri(t2, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE);
    g.texParameteri(t2, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
    g.framebufferTexture2D(fb, g.COLOR_ATTACHMENT0, t2, tex, 0);
    if (g.checkFramebufferStatus(fb) !== g.FRAMEBUFFER_COMPLETE)
      throw Error("Framebuffer unavailable");
    return target;
  }
  let sceneTarget = makeTarget();
  resizeTargets = () => {
    release(sceneTarget);
    sceneTarget = makeTarget();
  };

  g.useProgram(mainProg);
  g.uniform1i(uniform(mainProg, "u_baseNoise"), 0);
  g.uniform1i(uniform(mainProg, "u_detailNoise"), 1);
  const uResMain = uniform(mainProg, "u_res"),
    uTimeMain = uniform(mainProg, "u_time"),
    uLdrMain = uniform(mainProg, "u_ldr");

  g.useProgram(postProg);
  g.uniform1i(uniform(postProg, "u_scene"), 2);
  const uResPost = uniform(postProg, "u_res"),
    uTimePost = uniform(postProg, "u_time"),
    uBloomPost = uniform(postProg, "u_bloom"),
    uLdrPost = uniform(postProg, "u_ldr");

  renderFrame = (n) => {
    const t = n / 60;
    g.bindFramebuffer(fb, sceneTarget);
    g.viewport(0, 0, w, h);
    g.useProgram(mainProg);
    g.uniform2f(uResMain, w, h);
    g.uniform1f(uTimeMain, t);
    g.uniform1i(uLdrMain, ldr);
    g.drawArrays(g.TRIANGLES, 0, 3);

    g.bindFramebuffer(fb, null);
    g.viewport(0, 0, w, h);
    g.useProgram(postProg);
    g.uniform2f(uResPost, w, h);
    g.uniform1f(uTimePost, t);
    g.uniform1i(uBloomPost, +!tube);
    g.uniform1i(uLdrPost, ldr);
    g.drawArrays(g.TRIANGLES, 0, 3);

    if (compact) {
      if (previous) g.deleteSync(previous);
      previous = pending;
    } else if (pending) g.deleteSync(pending);
    pending = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0);
    g.flush();
  };

  crt.onclick = () => {
    tube = !tube;
    crt.textContent = tube ? "Bloom off" : "Bloom on";
    crt.setAttribute("aria-pressed", !tube);
    draw(current);
  };
}
