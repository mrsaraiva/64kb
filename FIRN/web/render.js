let pending, previous;
function ready() {
  return !previous || g.getSyncParameter(previous, g.SYNC_STATUS) === g.SIGNALED;
}

async function prepare() {
  const [common, quadV, dropsV, noiseF, skyF, caustF, sceneF, dropsF, mistF, compF, finF, terrainF] = GLSL;
  const extFloat = g.getExtension("EXT_color_buffer_float");
  const hdr = extFloat || g.getExtension("EXT_color_buffer_half_float");
  g.getExtension("OES_texture_float_linear");

  const rgbaFmt = hdr ? g.RGBA16F : g.RGBA8;
  const rgFmt = extFloat ? g.RG16F : rgbaFmt;
  const ps = compact ? 4 : 2;
  const head = (io) =>
    `#version 300 es\nprecision highp float;precision highp int;precision highp sampler3D;precision highp sampler2D;\n#define IO ${io}\n#define PS ${ps}\n` +
    (hdr ? "" : "#define NO_TERRAIN 1\n") + common;

  const vQuad = head("out") + quadV;
  const progs = await waitProgs([
    prog(head("in") + noiseF, vQuad, 1),
    prog(head("in") + skyF, vQuad, 1),
    prog(head("in") + caustF, vQuad, 1),
    prog(head("in") + sceneF, vQuad, 1),
    prog(head("in") + dropsF, head("out") + dropsV, 1),
    prog(head("in") + mistF, vQuad, 1),
    prog(head("in") + compF, vQuad, 1),
    prog(head("in") + finF, vQuad, 1),
    prog(head("in") + terrainF, vQuad, 1),
  ]);

  const samplers = [
    "t_noise", "t_sky", "t_caust", "t_scene",
    "t_dist", "t_mist", "t_mdist", "t_comp",
  ];
  const uLoc = progs.map((p) => {
    g.useProgram(p);
    samplers.forEach((name, unit) => {
      const loc = g.getUniformLocation(p, name);
      if (loc) g.uniform1i(loc, unit);
    });
    g.uniform1i(g.getUniformLocation(p, "t_terrain"), 9);
    return g.getUniformLocation(p, "U");
  });

  g.bindVertexArray(g.createVertexArray());
  const fb = g.FRAMEBUFFER, t2 = g.TEXTURE_2D, t3 = g.TEXTURE_3D;

  // Pass 0: Bake tiling 3D Worley/value noise once at startup -> unit 0.
  const nSize = compact ? 64 : 128;
  const nLvls = compact ? 5 : 6;
  const noiseTex = g.createTexture();
  g.activeTexture(g.TEXTURE0);
  g.bindTexture(t3, noiseTex);
  g.texStorage3D(t3, nLvls, g.RGBA8, nSize, nSize, nSize);
  g.texParameteri(t3, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);
  g.texParameteri(t3, g.TEXTURE_MAG_FILTER, g.LINEAR);
  for (const k of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T, g.TEXTURE_WRAP_R])
    g.texParameteri(t3, k, g.REPEAT);
  g.bindTexture(t3, null);

  const bakeFbo = g.createFramebuffer();
  g.bindFramebuffer(fb, bakeFbo);
  g.viewport(0, 0, nSize, nSize);
  g.useProgram(progs[0]);
  const nScale = 128 / nSize;
  for (let z = 0; z < nSize; z++) {
    g.framebufferTextureLayer(fb, g.COLOR_ATTACHMENT0, noiseTex, 0, z);
    if (z === 0 && g.checkFramebufferStatus(fb) !== g.FRAMEBUFFER_COMPLETE)
      throw Error("3D noise target unavailable");
    g.uniform4f(uLoc[0], nSize, nSize, z * nScale, 0);
    g.drawArrays(g.TRIANGLES, 0, 3);
  }
  g.bindFramebuffer(fb, null);

  g.activeTexture(g.TEXTURE0);
  g.bindTexture(t3, noiseTex);
  g.generateMipmap(t3);

  // Fixed world coordinates. Resizing the output never moves a height texel.
  const side = compact || !hdr ? 1024 : 2048;
  g.activeTexture(g.TEXTURE0 + 9);
  g.bindTexture(t2, g.createTexture());
  g.texStorage2D(t2, 1, rgbaFmt, side, side);
  g.texParameteri(t2, g.TEXTURE_MIN_FILTER, g.LINEAR);
  g.texParameteri(t2, g.TEXTURE_MAG_FILTER, g.LINEAR);
  g.bindFramebuffer(fb, bakeFbo);
  g.framebufferTexture2D(fb, g.COLOR_ATTACHMENT0, t2, g.getParameter(g.TEXTURE_BINDING_2D), 0);
  g.viewport(0, 0, side, side);
  g.useProgram(progs[8]);
  g.drawArrays(g.TRIANGLES, 0, 3);
  g.bindFramebuffer(fb, null);
  g.deleteFramebuffer(bakeFbo);

  const caustSize = compact ? 256 : 512;
  const caustLvls = compact ? 8 : 9;
  const skyW = compact ? 512 : 1024;
  const skyH = compact ? 256 : 512;
  const skyLvls = compact ? 8 : 9;
  const particles = compact ? 8000 : 48000;

  let tex = [], fbos = [], sizes = [];
  function makeTex(unit, fmt, tw, th, lvls, wrapS = g.CLAMP_TO_EDGE) {
    const t = g.createTexture();
    g.activeTexture(g.TEXTURE0 + unit);
    g.bindTexture(t2, t);
    g.texStorage2D(t2, lvls, fmt, tw, th);
    g.texParameteri(t2, g.TEXTURE_WRAP_S, wrapS);
    g.texParameteri(t2, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
    g.texParameteri(t2, g.TEXTURE_MAG_FILTER, g.LINEAR);
    g.texParameteri(t2, g.TEXTURE_MIN_FILTER, lvls > 1 ? g.LINEAR_MIPMAP_LINEAR : g.LINEAR);
    tex[unit] = t;
    return t;
  }

  function makeFbo(...units) {
    const f = g.createFramebuffer();
    g.bindFramebuffer(fb, f);
    units.forEach((u, i) =>
      g.framebufferTexture2D(fb, g.COLOR_ATTACHMENT0 + i, t2, tex[u], 0)
    );
    g.drawBuffers(units.map((_, i) => g.COLOR_ATTACHMENT0 + i));
    if (g.checkFramebufferStatus(fb) !== g.FRAMEBUFFER_COMPLETE)
      throw Error("Framebuffer unavailable");
    return f;
  }

  function buildTargets() {
    const pw = Math.max(w >> (compact ? 2 : 1), 1);
    const ph = Math.max(h >> (compact ? 2 : 1), 1);
    const compLvls = Math.min(8, Math.floor(Math.log2(Math.max(w, h))) + 1);
    sizes = [
      [caustSize, caustSize],
      [w, h],
      [pw, ph],
      [skyW, skyH],
    ];
    makeTex(1, rgbaFmt, skyW, skyH, skyLvls, g.REPEAT);
    makeTex(2, rgbaFmt, caustSize, caustSize, caustLvls);
    makeTex(3, rgbaFmt, w, h, 1);
    makeTex(4, rgFmt, w, h, 1);
    makeTex(5, rgbaFmt, pw, ph, 1);
    makeTex(6, rgFmt, pw, ph, 1);
    makeTex(7, rgbaFmt, w, h, compLvls);

    fbos = [
      null,
      makeFbo(1),
      makeFbo(2),
      makeFbo(3, 4),
      makeFbo(3),
      makeFbo(5, 6),
      makeFbo(7),
      null,
    ];
    g.bindFramebuffer(fb, null);
  }

  buildTargets();
  resizeTargets = () => {
    fbos.forEach((f) => f && g.deleteFramebuffer(f));
    tex.forEach((t) => t && g.deleteTexture(t));
    tex = [];
    fbos = [];
    buildTargets();
  };

  g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);

  // Exact 7-pass order from src/gpu.asm: [progIdx, fboIdx, sizeKind, mipUnit]
  const passes = [
    [1, 1, 3, 1],
    [2, 2, 0, 2],
    [3, 3, 1, 0],
    [4, 4, 1, 0],
    [5, 5, 2, 0],
    [6, 6, 1, 7],
    [7, 7, 1, 0],
  ];

  renderFrame = (n) => {
    const t = n / 60;
    const bloom = +!tube;
    for (const [pi, fi, si, mip] of passes) {
      g.bindFramebuffer(fb, fbos[fi]);
      const [vw, vh] = sizes[si];
      g.viewport(0, 0, vw, vh);
      g.useProgram(progs[pi]);
      g.uniform4f(uLoc[pi], w, h, t, pi === 7 ? bloom : 0);
      if (pi === 4) {
        g.enable(g.BLEND);
        g.drawArrays(g.TRIANGLES, 0, particles * 6);
        g.disable(g.BLEND);
      } else {
        g.drawArrays(g.TRIANGLES, 0, 3);
      }
      if (mip) {
        g.activeTexture(g.TEXTURE0 + mip);
        g.generateMipmap(t2);
      }
    }
    if (previous) g.deleteSync(previous);
    previous = pending;
    pending = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0);
    g.flush();
  };
}
