let pending;
function ready() {
  return !pending || g.getSyncParameter(pending, g.SYNC_STATUS) === g.SIGNALED;
}
let renderFrame = () => {};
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
  const [vsrc, sceneSrc, resolveSrc, bloomSrc, postSrc] = await new Response(
    raw,
  ).json();

  const hdr = !!(
    g.getExtension("EXT_color_buffer_float") ||
    g.getExtension("EXT_color_buffer_half_float")
  );
  const tex = g.TEXTURE_2D,
    fb = g.FRAMEBUFFER;
  const ifmt = hdr ? g.RGBA16F : g.RGBA8;
  const ptype = hdr ? g.HALF_FLOAT : g.UNSIGNED_BYTE;

  const scene = prog(sceneSrc, vsrc),
    resolve = prog(resolveSrc, vsrc),
    bloom = prog(bloomSrc, vsrc),
    post = prog(postSrc, vsrc);
  const U = (p, k) => g.getUniformLocation(p, k);

  g.bindVertexArray(g.createVertexArray());

  const mkTex = (tw, th) => {
    const t = g.createTexture();
    g.bindTexture(tex, t);
    g.texImage2D(tex, 0, ifmt, tw, th, 0, g.RGBA, ptype, null);
    g.texParameteri(tex, g.TEXTURE_MIN_FILTER, g.LINEAR);
    g.texParameteri(tex, g.TEXTURE_MAG_FILTER, g.LINEAR);
    g.texParameteri(tex, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE);
    g.texParameteri(tex, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
    return t;
  };
  const mkFbo = (attachments) => {
    const f = g.createFramebuffer();
    g.bindFramebuffer(fb, f);
    attachments.forEach((t, i) =>
      g.framebufferTexture2D(fb, g.COLOR_ATTACHMENT0 + i, tex, t, 0),
    );
    if (attachments.length > 1)
      g.drawBuffers(attachments.map((_, i) => g.COLOR_ATTACHMENT0 + i));
    if (g.checkFramebufferStatus(fb) !== g.FRAMEBUFFER_COMPLETE)
      throw Error("Framebuffer unavailable");
    return f;
  };

  let tgts;
  function allocTargets() {
    const bw = Math.max(1, w >> 1),
      bh = Math.max(1, h >> 1);
    const tColor = mkTex(w, h),
      tVol = mkTex(w, h),
      tComp = mkTex(w, h),
      tB0 = mkTex(bw, bh),
      tB1 = mkTex(bw, bh);
    tgts = {
      bw,
      bh,
      tColor,
      tVol,
      tComp,
      tB0,
      tB1,
      fScene: mkFbo([tColor, tVol]),
      fComp: mkFbo([tComp]),
      fB0: mkFbo([tB0]),
      fB1: mkFbo([tB1]),
    };
    g.bindFramebuffer(fb, null);
  }
  function freeTargets() {
    if (!tgts) return;
    for (const f of [tgts.fScene, tgts.fComp, tgts.fB0, tgts.fB1])
      g.deleteFramebuffer(f);
    for (const t of [tgts.tColor, tgts.tVol, tgts.tComp, tgts.tB0, tgts.tB1])
      g.deleteTexture(t);
  }
  allocTargets();
  resizeTargets = () => {
    freeTargets();
    allocTargets();
  };

  const sLoc = { res: U(scene, "uRes"), time: U(scene, "uTime") };
  const rLoc = {
    t0: U(resolve, "uTex0"),
    t1: U(resolve, "uTex1"),
    res: U(resolve, "uRes"),
  };
  const bLoc = {
    t0: U(bloom, "uTex0"),
    res: U(bloom, "uRes"),
    pass: U(bloom, "uPass"),
  };
  const pLoc = {
    t0: U(post, "uTex0"),
    t1: U(post, "uTex1"),
    res: U(post, "uRes"),
    time: U(post, "uTime"),
    frame: U(post, "uFrame"),
    flipY: U(post, "uFlipY"),
    bloomAmt: U(post, "uBloomAmt"),
  };

  renderFrame = (n) => {
    const t = n / 60;
    g.disable(g.DEPTH_TEST);

    g.bindFramebuffer(fb, tgts.fScene);
    g.viewport(0, 0, w, h);
    g.useProgram(scene);
    g.uniform2f(sLoc.res, w, h);
    g.uniform1f(sLoc.time, t);
    g.drawArrays(g.TRIANGLES, 0, 3);

    g.bindFramebuffer(fb, tgts.fComp);
    g.useProgram(resolve);
    g.activeTexture(g.TEXTURE0);
    g.bindTexture(tex, tgts.tColor);
    g.activeTexture(g.TEXTURE1);
    g.bindTexture(tex, tgts.tVol);
    g.uniform1i(rLoc.t0, 0);
    g.uniform1i(rLoc.t1, 1);
    g.uniform2f(rLoc.res, w, h);
    g.drawArrays(g.TRIANGLES, 0, 3);

    if (!tube) {
      g.viewport(0, 0, tgts.bw, tgts.bh);
      g.useProgram(bloom);
      g.uniform2f(bLoc.res, tgts.bw, tgts.bh);
      g.uniform1i(bLoc.t0, 0);
      for (let p = 0; p < 4; p++) {
        g.bindFramebuffer(fb, p & 1 ? tgts.fB1 : tgts.fB0);
        g.activeTexture(g.TEXTURE0);
        g.bindTexture(
          tex,
          p === 0 ? tgts.tComp : p & 1 ? tgts.tB0 : tgts.tB1,
        );
        g.uniform1i(bLoc.pass, p === 0 ? 0 : p & 1 ? 1 : 2);
        g.drawArrays(g.TRIANGLES, 0, 3);
      }
    }

    g.bindFramebuffer(fb, null);
    g.viewport(0, 0, w, h);
    g.useProgram(post);
    g.activeTexture(g.TEXTURE0);
    g.bindTexture(tex, tgts.tComp);
    g.activeTexture(g.TEXTURE1);
    g.bindTexture(tex, tgts.tB1);
    g.uniform1i(pLoc.t0, 0);
    g.uniform1i(pLoc.t1, 1);
    g.uniform2f(pLoc.res, w, h);
    g.uniform1f(pLoc.time, t);
    g.uniform1i(pLoc.frame, n);
    g.uniform1f(pLoc.flipY, 0.0);
    g.uniform1f(pLoc.bloomAmt, tube ? 0.0 : 0.5);
    g.drawArrays(g.TRIANGLES, 0, 3);

    if (pending) g.deleteSync(pending);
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
