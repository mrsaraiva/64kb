let pending;
function ready() {
  return !pending || g.getSyncParameter(pending, g.SYNC_STATUS) === g.SIGNALED;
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
  const [qv, cf, sv, sf, rf, scf, bf, pf] = await new Response(raw).json();

  const extFloat = g.getExtension("EXT_color_buffer_float");
  const extHalf = g.getExtension("EXT_color_buffer_half_float");
  const extBlend = g.getExtension("EXT_float_blend");
  const hdrFmt = extFloat || extHalf ? g.RGBA16F : g.RGBA8;
  const gridFmt = extFloat ? g.RGBA32F : hdrFmt;
  const canBlendFloat = !!(extFloat || extHalf) && (extBlend || !extFloat || !!extHalf);

  const fb = g.FRAMEBUFFER;
  const tx = g.TEXTURE_2D;

  function makeFbo(iw, ih, fmt, filter) {
    const tex = g.createTexture();
    g.bindTexture(tx, tex);
    g.texStorage2D(tx, 1, fmt, iw, ih);
    g.texParameteri(tx, g.TEXTURE_MIN_FILTER, filter);
    g.texParameteri(tx, g.TEXTURE_MAG_FILTER, filter);
    g.texParameteri(tx, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE);
    g.texParameteri(tx, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
    const fbo = g.createFramebuffer();
    g.bindFramebuffer(fb, fbo);
    g.framebufferTexture2D(fb, g.COLOR_ATTACHMENT0, tx, tex, 0);
    if (g.checkFramebufferStatus(fb) !== g.FRAMEBUFFER_COMPLETE) {
      throw Error("Framebuffer unavailable");
    }
    return { tex, fbo, w: iw, h: ih };
  }

  function dropFbo(t) {
    if (!t) return;
    g.deleteFramebuffer(t.fbo);
    g.deleteTexture(t.tex);
  }

  const vao = g.createVertexArray();
  g.bindVertexArray(vao);

  const progCaustics = prog(cf, qv);
  const progSplat = prog(sf, sv);
  const progResolve = prog(rf, qv);
  const progScene = prog(scf, qv);
  const progBloom = prog(bf, qv);
  const progPost = prog(pf, qv);

  const uni = (pr, k) => g.getUniformLocation(pr, k);
  const loc = {
    cTime: uni(progCaustics, "uTime"),
    spTime: uni(progSplat, "uTime"),
    spGrid: uni(progSplat, "uPhotonGrid"),
    rRaw: uni(progResolve, "uCausticRaw"),
    scTime: uni(progScene, "uTime"),
    scRes: uni(progScene, "uResolution"),
    scCaus: uni(progScene, "uCausticMap"),
    bSrc: uni(progBloom, "uSrc"),
    bMode: uni(progBloom, "uMode"),
    bTexel: uni(progBloom, "uTexelSize"),
    pScene: uni(progPost, "uSceneTex"),
    pBloom: uni(progPost, "uBloomTex"),
    pTime: uni(progPost, "uTime"),
    pFrame: uni(progPost, "uFrame"),
    pFlipY: uni(progPost, "uFlipY"),
    pBloomOn: uni(progPost, "uBloomOn"),
    pRes: uni(progPost, "uResolution"),
  };

  const CAUSTIC_RES = 1024;
  const photonGrid = makeFbo(768, 512, gridFmt, g.NEAREST);
  let rawFmt = hdrFmt;
  let causticRaw = makeFbo(CAUSTIC_RES, CAUSTIC_RES, rawFmt, g.LINEAR);
  if (!canBlendFloat && rawFmt !== g.RGBA8) {
    dropFbo(causticRaw);
    rawFmt = g.RGBA8;
    causticRaw = makeFbo(CAUSTIC_RES, CAUSTIC_RES, rawFmt, g.LINEAR);
  }
  const causticMap = makeFbo(CAUSTIC_RES, CAUSTIC_RES, hdrFmt, g.LINEAR);

  let sceneTgt, bloomA, bloomB;
  function allocScreen() {
    dropFbo(sceneTgt);
    dropFbo(bloomA);
    dropFbo(bloomB);
    const bw = Math.max(1, w >> 1);
    const bh = Math.max(1, h >> 1);
    sceneTgt = makeFbo(w, h, hdrFmt, g.LINEAR);
    bloomA = makeFbo(bw, bh, hdrFmt, g.LINEAR);
    bloomB = makeFbo(bw, bh, hdrFmt, g.LINEAR);
  }
  allocScreen();
  resizeTargets = allocScreen;

  let lastCausticFrame = -1;

  renderFrame = (n) => {
    const t = n / 60;
    const bw = bloomA.w;
    const bh = bloomA.h;

    if (n > 0 && n < count - 1) {
      // Trace & splat 256x256x6 optical caustics once glass begins clearing (t > 22s)
      if (t > 22.0 && lastCausticFrame !== n) {
        g.bindFramebuffer(fb, photonGrid.fbo);
        g.viewport(0, 0, 768, 512);
        g.useProgram(progCaustics);
        g.uniform1f(loc.cTime, t);
        g.drawArrays(g.TRIANGLES, 0, 3);

        g.bindFramebuffer(fb, causticRaw.fbo);
        g.viewport(0, 0, CAUSTIC_RES, CAUSTIC_RES);
        g.clearColor(0, 0, 0, 0);
        g.clear(g.COLOR_BUFFER_BIT);
        g.enable(g.BLEND);
        g.blendFunc(g.ONE, g.ONE);
        g.useProgram(progSplat);
        g.uniform1f(loc.spTime, t);
        g.activeTexture(g.TEXTURE0);
        g.bindTexture(tx, photonGrid.tex);
        g.uniform1i(loc.spGrid, 0);
        g.drawArraysInstanced(g.TRIANGLES, 0, 255 * 255 * 6, 6);
        g.disable(g.BLEND);

        g.bindFramebuffer(fb, causticMap.fbo);
        g.viewport(0, 0, CAUSTIC_RES, CAUSTIC_RES);
        g.useProgram(progResolve);
        g.activeTexture(g.TEXTURE0);
        g.bindTexture(tx, causticRaw.tex);
        g.uniform1i(loc.rRaw, 0);
        g.drawArrays(g.TRIANGLES, 0, 3);
        lastCausticFrame = n;
      } else if (t <= 22.0 && lastCausticFrame !== -2) {
        g.bindFramebuffer(fb, causticMap.fbo);
        g.viewport(0, 0, CAUSTIC_RES, CAUSTIC_RES);
        g.clearColor(0, 0, 0, 0);
        g.clear(g.COLOR_BUFFER_BIT);
        lastCausticFrame = -2;
      }

      // Main HDR scene + 4x RGSS glass pass
      g.bindFramebuffer(fb, sceneTgt.fbo);
      g.viewport(0, 0, w, h);
      g.useProgram(progScene);
      g.uniform1f(loc.scTime, t);
      g.uniform2f(loc.scRes, w, h);
      g.activeTexture(g.TEXTURE0);
      g.bindTexture(tx, causticMap.tex);
      g.uniform1i(loc.scCaus, 0);
      g.drawArrays(g.TRIANGLES, 0, 3);

      // Dual-pass HDR bloom when Bloom is enabled (!tube)
      if (!tube) {
        g.useProgram(progBloom);
        g.viewport(0, 0, bw, bh);
        g.activeTexture(g.TEXTURE0);
        g.uniform1i(loc.bSrc, 0);

        g.bindFramebuffer(fb, bloomA.fbo);
        g.uniform1i(loc.bMode, 0);
        g.uniform2f(loc.bTexel, 1 / w, 1 / h);
        g.bindTexture(tx, sceneTgt.tex);
        g.drawArrays(g.TRIANGLES, 0, 3);

        for (let pass = 0; pass < 2; pass++) {
          g.bindFramebuffer(fb, bloomB.fbo);
          g.uniform1i(loc.bMode, 1);
          g.uniform2f(loc.bTexel, 1 / bw, 1 / bh);
          g.bindTexture(tx, bloomA.tex);
          g.drawArrays(g.TRIANGLES, 0, 3);

          g.bindFramebuffer(fb, bloomA.fbo);
          g.uniform1i(loc.bMode, 2);
          g.bindTexture(tx, bloomB.tex);
          g.drawArrays(g.TRIANGLES, 0, 3);
        }
      }
    }

    // Final composite: DOF bokeh, bloom toggle, ACES filmic, SDF title, pure black frame 0/4319
    g.bindFramebuffer(fb, null);
    g.viewport(0, 0, w, h);
    g.useProgram(progPost);
    g.uniform1f(loc.pTime, t);
    g.uniform1i(loc.pFrame, n);
    g.uniform1i(loc.pFlipY, 0);
    g.uniform1i(loc.pBloomOn, +!tube);
    g.uniform2f(loc.pRes, w, h);
    g.activeTexture(g.TEXTURE0);
    g.bindTexture(tx, sceneTgt.tex);
    g.uniform1i(loc.pScene, 0);
    g.activeTexture(g.TEXTURE1);
    g.bindTexture(tx, bloomA.tex);
    g.uniform1i(loc.pBloom, 1);
    g.drawArrays(g.TRIANGLES, 0, 3);

    if (pending) g.deleteSync(pending);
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
