const options = new URLSearchParams(location.search);
const compact = options.has("eco");
let pending, previous;
function ready() {
  return (
    !previous || g.getSyncParameter(previous, g.SYNC_STATUS) === g.SIGNALED
  );
}
let renderFrame;
async function loadDemo() {
  play.disabled = seek.disabled = crt.disabled = true;
  stats.textContent = "Preparing…";
  try {
    await prepare();
    crt.onclick = () => {
      tube = !tube;
      crt.textContent = tube ? "Bloom off" : "Bloom on";
      crt.setAttribute("aria-pressed", !tube);
      draw(displayed);
    };
    play.disabled = seek.disabled = crt.disabled = false;
    stats.textContent = "";
    showCover();
  } catch (err) {
    stats.textContent = "";
    errorText.textContent = err.message;
  }
}
async function prepare() {
  if (navigator.gpu && !options.has("gl")) {
    try {
      await prepareGPU(WGSL);
      return;
    } catch (err) {
      console.warn("WebGPU unavailable", err);
    }
  }
  g = screenGl.getContext("webgl2", { antialias: false, alpha: false });
  if (!g) throw Error("Enable WebGPU or WebGL 2");
  const [vSrc, noiseSrc, cloudsRaw, mainSrc, postSrc, fftSrc] = GLSL;
  const hdr =
    g.getExtension("EXT_color_buffer_float") ||
    g.getExtension("EXT_color_buffer_half_float");
  const format = hdr ? g.RGBA16F : g.RGBA8;
  const ldr = hdr ? 0 : 1;
  const cloudsSrc = cloudsRaw;

  const ocean = oceanGL(fftSrc, hdr, vSrc);
  const noiseProg = prog(noiseSrc, vSrc),
    cloudProg = prog(cloudsSrc, vSrc),
    mainProg = prog(
      ocean
        ? mainSrc
        : mainSrc.replace(
            "return textureLod(sea",
            "return vec3(.013*sin(17.*p.x+u_time)+.008*sin(29.*p.y+2.*u_time),0.,0.);return textureLod(sea",
          ),
      vSrc,
    ),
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

  function makeTex(tw, th, unit) {
    const tex = g.createTexture();
    g.activeTexture(unit);
    g.bindTexture(t2, tex);
    g.texStorage2D(t2, 1, format, tw, th);
    g.texParameteri(t2, g.TEXTURE_MIN_FILTER, g.LINEAR);
    g.texParameteri(t2, g.TEXTURE_MAG_FILTER, g.LINEAR);
    g.texParameteri(t2, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE);
    g.texParameteri(t2, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
    return tex;
  }

  let cw, ch, cloudTarget, sceneTarget, cloudTex, cloudDepthTex, sceneTex;
  function makeTargets() {
    cw = Math.max(w >> (compact ? 2 : 1), 1);
    ch = Math.max(h >> (compact ? 2 : 1), 1);
    cloudTarget = g.createFramebuffer();
    g.bindFramebuffer(fb, cloudTarget);
    cloudTex = makeTex(cw, ch, g.TEXTURE0);
    cloudDepthTex = makeTex(cw, ch, g.TEXTURE1);
    g.framebufferTexture2D(fb, g.COLOR_ATTACHMENT0, t2, cloudTex, 0);
    g.framebufferTexture2D(fb, g.COLOR_ATTACHMENT1, t2, cloudDepthTex, 0);
    g.drawBuffers([g.COLOR_ATTACHMENT0, g.COLOR_ATTACHMENT1]);
    if (g.checkFramebufferStatus(fb) !== g.FRAMEBUFFER_COMPLETE)
      throw Error("Framebuffer unavailable");

    sceneTarget = g.createFramebuffer();
    g.bindFramebuffer(fb, sceneTarget);
    sceneTex = makeTex(w, h, g.TEXTURE2);
    g.framebufferTexture2D(fb, g.COLOR_ATTACHMENT0, t2, sceneTex, 0);
    if (g.checkFramebufferStatus(fb) !== g.FRAMEBUFFER_COMPLETE)
      throw Error("Framebuffer unavailable");
  }
  makeTargets();
  resizeTargets = () => {
    g.deleteFramebuffer(cloudTarget);
    g.deleteTexture(cloudTex);
    g.deleteTexture(cloudDepthTex);
    g.deleteFramebuffer(sceneTarget);
    g.deleteTexture(sceneTex);
    makeTargets();
  };

  g.useProgram(cloudProg);
  g.uniform1i(uniform(cloudProg, "u_baseNoise"), 0);
  g.uniform1i(uniform(cloudProg, "u_detailNoise"), 1);
  const uResCloud = uniform(cloudProg, "u_res"),
    uTimeCloud = uniform(cloudProg, "u_time"),
    uLdrCloud = uniform(cloudProg, "u_ldr");

  g.useProgram(mainProg);
  g.uniform1i(uniform(mainProg, "sea"), 4);
  g.uniform1i(uniform(mainProg, "u_cloud"), 0);
  g.uniform1i(uniform(mainProg, "u_cloudDepth"), 1);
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
    ocean?.(t);
    g.bindFramebuffer(fb, cloudTarget);
    g.invalidateFramebuffer(fb, [g.COLOR_ATTACHMENT0, g.COLOR_ATTACHMENT1]);
    g.viewport(0, 0, cw, ch);
    g.useProgram(cloudProg);
    g.uniform2f(uResCloud, w, h);
    g.uniform1f(uTimeCloud, t);
    g.uniform1i(uLdrCloud, ldr);
    g.drawArrays(g.TRIANGLES, 0, 3);

    g.bindFramebuffer(fb, sceneTarget);
    g.invalidateFramebuffer(fb, [g.COLOR_ATTACHMENT0]);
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

    if (previous) g.deleteSync(previous);
    previous = pending;
    pending = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0);
    g.flush();
  };
}
