// Keep GLSL gzipped until the page opens; synth & player UI stay lightweight.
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
  const [quadSrc, sceneSrc, volSrc, blurSrc, postSrc] = await new Response(
    raw,
  ).json();

  const hdr = !!(
    g.getExtension("EXT_color_buffer_float") ||
    g.getExtension("EXT_color_buffer_half_float")
  );
  const intFmt = hdr ? g.RGBA16F : g.RGBA8;
  const pixTyp = hdr ? g.HALF_FLOAT : g.UNSIGNED_BYTE;
  const tex = g.TEXTURE_2D,
    fb = g.FRAMEBUFFER;

  const pScene = prog(sceneSrc, quadSrc),
    pVol = prog(volSrc, quadSrc),
    pBlur = prog(blurSrc, quadSrc),
    pPost = prog(postSrc, quadSrc);

  const vao = g.createVertexArray();
  g.bindVertexArray(vao);

  function makeTarget(tw, th, filter) {
    tw = Math.max(1, Math.floor(tw));
    th = Math.max(1, Math.floor(th));
    const fbo = g.createFramebuffer();
    g.bindFramebuffer(fb, fbo);
    const t = g.createTexture();
    g.activeTexture(g.TEXTURE0);
    g.bindTexture(tex, t);
    g.texImage2D(tex, 0, intFmt, tw, th, 0, g.RGBA, pixTyp, null);
    g.texParameteri(tex, g.TEXTURE_MIN_FILTER, filter);
    g.texParameteri(tex, g.TEXTURE_MAG_FILTER, filter);
    g.texParameteri(tex, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE);
    g.texParameteri(tex, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
    g.framebufferTexture2D(fb, g.COLOR_ATTACHMENT0, tex, t, 0);
    if (g.checkFramebufferStatus(fb) !== g.FRAMEBUFFER_COMPLETE)
      throw Error("Framebuffer unavailable");
    return { fbo, tex: t, w: tw, h: th };
  }

  let fScene, fVolA, fVolB, fBloomA, fBloomB, rendered = -1;
  function buildTargets() {
    fScene = makeTarget(w, h, g.LINEAR);
    fVolA = makeTarget(w >> 1, h >> 1, g.LINEAR);
    fVolB = makeTarget(w >> 1, h >> 1, g.LINEAR);
    fBloomA = makeTarget(w >> 2, h >> 2, g.LINEAR);
    fBloomB = makeTarget(w >> 2, h >> 2, g.LINEAR);
    rendered = -1;
  }
  buildTargets();
  resizeTargets = () => {
    for (const rt of [fScene, fVolA, fVolB, fBloomA, fBloomB]) {
      g.deleteTexture(rt.tex);
      g.deleteFramebuffer(rt.fbo);
    }
    buildTargets();
  };

  const locs = new Map();
  function ul(p, n) {
    let m = locs.get(p);
    if (!m) {
      m = new Map();
      locs.set(p, m);
    }
    let l = m.get(n);
    if (l === undefined) {
      l = g.getUniformLocation(p, n);
      m.set(n, l);
    }
    return l;
  }
  function u1f(p, n, v) { const l = ul(p, n); if (l) g.uniform1f(l, v); }
  function u1i(p, n, v) { const l = ul(p, n); if (l) g.uniform1i(l, v); }
  function u2f(p, n, x, y) { const l = ul(p, n); if (l) g.uniform2f(l, x, y); }
  function u3f(p, n, x, y, z) { const l = ul(p, n); if (l) g.uniform3f(l, x, y, z); }
  function bindTex(p, n, unit, t) {
    g.activeTexture(g.TEXTURE0 + unit);
    g.bindTexture(tex, t);
    u1i(p, n, unit);
  }

  // Exact 4-act choreography keyframes matching native src/main.c
  const KEYS = [
    [ 0.0, -0.84, 0.23, -4.35, -0.45, 0.16, -1.50, 1.65, -0.17,  7.5, 0.14, 2.20, 0.000],
    [10.5, -0.72, 0.25, -3.72, -0.42, 0.17, -1.55, 1.68, -0.14,  6.0, 0.12, 2.00, 0.001],
    [18.0, -0.52, 0.34, -2.95, -0.12, 0.36,  0.20, 1.75, -0.04,  4.4, 0.10, 2.60, 0.002],
    [27.0, -0.38, 0.50, -1.65,  0.02, 0.50,  2.20, 1.85,  0.16,  2.4, 0.08, 3.50, 0.003],
    [36.0, -0.18, 0.54,  0.25,  1.12, 0.60,  3.35, 2.40,  0.28,  0.2, 0.08, 3.30, 0.008],
    [46.0, -0.05, 0.53,  0.78,  1.14, 0.58,  3.35, 2.65,  0.31, -1.3, 0.07, 2.85, 0.010],
    [53.5,  0.02, 0.58,  1.25,  1.05, 0.60,  4.10, 2.25,  0.33, -2.4, 0.06, 3.20, 0.006],
    [57.5,  0.05, 0.68,  3.60,  0.45, 0.60, 12.00, 1.80,  0.35, -3.5, 0.05, 5.50, 0.002],
    [64.0,  0.24, 0.78,  5.15,  0.48, 0.58, 16.50, 1.65,  0.37, -4.3, 0.04, 7.00, 0.000],
    [72.0,  0.42, 0.88,  6.20,  0.45, 0.56, 18.00, 1.62,  0.38, -4.9, 0.04, 7.50, 0.000],
  ];

  function hermite(p0, p1, p2, p3, t0, t1, t2, t3, u) {
    const dt = t2 - t1;
    const m1 = ((p2 - p0) / (t2 - t0)) * dt;
    const m2 = ((p3 - p1) / (t3 - t1)) * dt;
    const u2 = u * u, u3 = u2 * u;
    return (2*u3 - 3*u2 + 1)*p1 + (u3 - 2*u2 + u)*m1 + (-2*u3 + 3*u2)*p2 + (u3 - u2)*m2;
  }

  const kf = new Float32Array(12);
  function evalState(t) {
    const n = KEYS.length;
    let i = 0;
    while (i + 1 < n && t > KEYS[i + 1][0]) i++;
    if (i >= n - 1) i = n - 2;
    const i0 = i > 0 ? i - 1 : 0, i1 = i, i2 = i + 1, i3 = i + 2 < n ? i + 2 : n - 1;
    const t1 = KEYS[i1][0], t2 = KEYS[i2][0];
    const t0 = i0 === i1 ? t1 - (t2 - t1) : KEYS[i0][0];
    const t3 = i3 === i2 ? t2 + (t2 - t1) : KEYS[i3][0];
    const u = Math.max(0, Math.min(1, (t - t1) / (t2 - t1)));
    for (let k = 0; k < 12; k++)
      kf[k] = hermite(KEYS[i0][k+1], KEYS[i1][k+1], KEYS[i2][k+1], KEYS[i3][k+1], t0, t1, t2, t3, u);
  }

  renderFrame = (frame) => {
    const t = frame / 60;
    evalState(t);
    const elevRad = kf[8] * (Math.PI / 180);
    const sx = Math.sin(kf[9]) * Math.cos(elevRad);
    const sy = Math.sin(elevRad);
    const sz = Math.cos(kf[9]) * Math.cos(elevRad);

    g.disable(g.DEPTH_TEST);
    g.bindVertexArray(vao);

    if (rendered !== frame) {
      rendered = frame;
      // 1. Scene Pass
      g.bindFramebuffer(fb, fScene.fbo);
      g.viewport(0, 0, fScene.w, fScene.h);
      g.useProgram(pScene);
      u2f(pScene, "uRes", w, h);
      u1f(pScene, "uTime", t);
      u1i(pScene, "uFrame", frame);
      u3f(pScene, "uCamPos", kf[0], kf[1], kf[2]);
      u3f(pScene, "uCamTarget", kf[3], kf[4], kf[5]);
      u1f(pScene, "uFocal", kf[6]);
      u1f(pScene, "uWaterY", kf[7]);
      u3f(pScene, "uSunDir", sx, sy, sz);
      u1f(pScene, "uSunElev", kf[8]);
      u1f(pScene, "uFocusDist", kf[10]);
      u1f(pScene, "uCocScale", kf[11]);
      g.drawArrays(g.TRIANGLES, 0, 3);

      // 2. Half-res Volumetric Mist & God-rays
      g.bindFramebuffer(fb, fVolA.fbo);
      g.viewport(0, 0, fVolA.w, fVolA.h);
      g.useProgram(pVol);
      bindTex(pVol, "uSceneTex", 0, fScene.tex);
      u2f(pVol, "uRes", w, h);
      u1f(pVol, "uTime", t);
      u1i(pVol, "uFrame", frame);
      u3f(pVol, "uCamPos", kf[0], kf[1], kf[2]);
      u3f(pVol, "uCamTarget", kf[3], kf[4], kf[5]);
      u1f(pVol, "uFocal", kf[6]);
      u1f(pVol, "uWaterY", kf[7]);
      u3f(pVol, "uSunDir", sx, sy, sz);
      u1f(pVol, "uSunElev", kf[8]);
      g.drawArrays(g.TRIANGLES, 0, 3);

      // 3. Separable Gaussian Blur on Volumetrics
      g.useProgram(pBlur);
      u1i(pBlur, "uExtract", 0);
      g.bindFramebuffer(fb, fVolB.fbo);
      bindTex(pBlur, "uTex", 0, fVolA.tex);
      u2f(pBlur, "uDir", 2 / w, 0);
      g.drawArrays(g.TRIANGLES, 0, 3);

      g.bindFramebuffer(fb, fVolA.fbo);
      bindTex(pBlur, "uTex", 0, fVolB.tex);
      u2f(pBlur, "uDir", 0, 2 / h);
      g.drawArrays(g.TRIANGLES, 0, 3);
    }

    // 4. Quarter-res Bloom Extract & Separable Blur
    if (!tube) {
      g.useProgram(pBlur);
      g.viewport(0, 0, fBloomA.w, fBloomA.h);
      g.bindFramebuffer(fb, fBloomA.fbo);
      bindTex(pBlur, "uTex", 0, fScene.tex);
      u1i(pBlur, "uExtract", 1);
      u2f(pBlur, "uDir", 1 / w, 1 / h);
      g.drawArrays(g.TRIANGLES, 0, 3);

      u1i(pBlur, "uExtract", 0);
      g.bindFramebuffer(fb, fBloomB.fbo);
      bindTex(pBlur, "uTex", 0, fBloomA.tex);
      u2f(pBlur, "uDir", 4 / w, 0);
      g.drawArrays(g.TRIANGLES, 0, 3);

      g.bindFramebuffer(fb, fBloomA.fbo);
      bindTex(pBlur, "uTex", 0, fBloomB.tex);
      u2f(pBlur, "uDir", 0, 4 / h);
      g.drawArrays(g.TRIANGLES, 0, 3);
    }

    // 5. Post-process Composite
    g.bindFramebuffer(fb, null);
    g.viewport(0, 0, w, h);
    g.useProgram(pPost);
    bindTex(pPost, "uSceneTex", 0, fScene.tex);
    bindTex(pPost, "uVolTex", 1, fVolA.tex);
    bindTex(pPost, "uBloomTex", 2, fBloomA.tex);
    u2f(pPost, "uRes", w, h);
    u1f(pPost, "uTime", t);
    u1i(pPost, "uFrame", frame);
    u1f(pPost, "uFocusDist", kf[10]);
    u1f(pPost, "uCocScale", kf[11]);
    u1i(pPost, "uBloom", +!tube);
    g.drawArrays(g.TRIANGLES, 0, 3);

    if (compact) {
      if (previous) g.deleteSync(previous);
      previous = pending;
    } else if (pending) g.deleteSync(pending);
    pending = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0);
    g.flush();
  };

  const effect = crt.textContent.split(" ")[0];
  crt.onclick = () => {
    tube = !tube;
    crt.textContent = effect + (tube ? " off" : " on");
    crt.setAttribute("aria-pressed", !tube);
    draw(current);
  };
}
