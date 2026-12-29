let pending, previous;
function ready() {
  return !previous || g.getSyncParameter(previous, g.SYNC_STATUS) === g.SIGNALED;
}

async function prepare() {
  const [common, quadV, dropV, noiseF, canopyF, sceneF, dropF, mistF, compF, finF, reliefF, shootsF] = GLSL;
  const extFloat = g.getExtension("EXT_color_buffer_float");
  const hdr = extFloat || g.getExtension("EXT_color_buffer_half_float");
  g.getExtension("OES_texture_float_linear");

  const rgbaFmt = hdr ? g.RGBA16F : g.RGBA8;
  const rgFmt = extFloat ? g.RG16F : rgbaFmt;
  const eco = compact ? 1 : 0;
  const ps = compact ? 4 : 2;
  const head = (io) =>
    `#version 300 es\nprecision highp float;precision highp int;precision highp sampler3D;precision highp sampler2D;\n#define IO ${io}\n#define ECO ${eco}\n#define PS ${ps}\n` +
    common;

  const vQuad = head("out") + quadV;
  const progs = await waitProgs([
    prog(head("in") + noiseF, vQuad, 1),
    prog(head("in") + canopyF, vQuad, 1),
    prog(head("in") + sceneF, vQuad, 1),
    prog(head("in") + dropF, head("out") + dropV, 1),
    prog(head("in") + mistF, vQuad, 1),
    prog(head("in") + compF, vQuad, 1),
    prog(head("in") + finF, vQuad, 1),
    prog(head("in") + reliefF, vQuad, 1),
    prog(head("in") + shootsF, vQuad, 1),
  ]);

  const samplers = [
    "t_noise", "t_canopy", "t_scene", "t_dist", "t_mist", "t_mdist", "t_comp", "", "t_relief", "t_shoots",
  ];
  const uLoc = progs.map((p) => {
    g.useProgram(p);
    samplers.forEach((name, unit) => {
      if (!name) return;
      const loc = g.getUniformLocation(p, name);
      if (loc) g.uniform1i(loc, unit);
    });
    return g.getUniformLocation(p, "U");
  });

  g.bindVertexArray(g.createVertexArray());
  const fb = g.FRAMEBUFFER, t2 = g.TEXTURE_2D, t3 = g.TEXTURE_3D;

  function bake3D(unit, progIdx, size, lvls, fmt, wrap, zScale) {
    const tex3 = g.createTexture();
    g.activeTexture(g.TEXTURE0 + unit);
    g.bindTexture(t3, tex3);
    g.texStorage3D(t3, lvls, fmt, size, size, size);
    g.texParameteri(t3, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);
    g.texParameteri(t3, g.TEXTURE_MAG_FILTER, g.LINEAR);
    for (const k of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T, g.TEXTURE_WRAP_R])
      g.texParameteri(t3, k, wrap);
    g.bindTexture(t3, null);

    const bakeFbo = g.createFramebuffer();
    g.bindFramebuffer(fb, bakeFbo);
    g.viewport(0, 0, size, size);
    g.useProgram(progs[progIdx]);
    for (let z = 0; z < size; z++) {
      g.framebufferTextureLayer(fb, g.COLOR_ATTACHMENT0, tex3, 0, z);
      if (z === 0 && g.checkFramebufferStatus(fb) !== g.FRAMEBUFFER_COMPLETE)
        throw Error("3D bake target unavailable");
      g.uniform4f(uLoc[progIdx], size, size, z * zScale, 0);
      g.drawArrays(g.TRIANGLES, 0, 3);
    }
    g.bindFramebuffer(fb, null);
    g.deleteFramebuffer(bakeFbo);
    g.activeTexture(g.TEXTURE0 + unit);
    g.bindTexture(t3, tex3);
    g.generateMipmap(t3);
  }

  // Bake 0: 128^3 (64^3 in ?eco) RGBA8 tiling Worley/value noise -> unit 0.
  const nSize = compact ? 64 : 128;
  bake3D(0, 0, nSize, compact ? 5 : 6, g.RGBA8, g.REPEAT, 128 / nSize);
  // Bake 1: 64^3 R8 canopy density volume (samples unit 0!) -> unit 1.
  bake3D(1, 1, 64, 7, g.R8, g.CLAMP_TO_EDGE, 1);

  bake3D(9, 8, 128, 1, g.R8, g.CLAMP_TO_EDGE, 1);

  const particles = compact ? 12000 : 65536;
  let tex = [], fbos = [], sizes = [];

  function makeTex(unit, fmt, tw, th, lvls) {
    const t = g.createTexture();
    g.activeTexture(g.TEXTURE0 + unit);
    g.bindTexture(t2, t);
    g.texStorage2D(t2, lvls, fmt, tw, th);
    g.texParameteri(t2, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE);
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

  // Static atlas survives canvas resizes. The shader only samples it in pass 1.
  const divisor = compact ? 2 : 1;
  makeTex(8, g.RGBA8, 3072 / divisor, 4096 / divisor, 1);
  const atlas = makeFbo(8);
  delete tex[8];
  g.viewport(0, 0, 3072 / divisor, 4096 / divisor);
  g.useProgram(progs[7]);
  g.drawArrays(g.TRIANGLES, 0, 3);
  g.deleteFramebuffer(atlas);

  function buildTargets() {
    const mw = Math.max(w >> (compact ? 2 : 1), 1);
    const mh = Math.max(h >> (compact ? 2 : 1), 1);
    const compLvls = Math.min(8, Math.floor(Math.log2(Math.max(w, h))) + 1);
    sizes = [
      [w, h],
      [mw, mh],
    ];
    makeTex(2, rgbaFmt, w, h, 1);
    makeTex(3, rgFmt, w, h, 1);
    makeTex(4, rgbaFmt, mw, mh, 1);
    makeTex(5, rgFmt, mw, mh, 1);
    makeTex(6, rgbaFmt, w, h, compLvls);

    fbos = [
      null,
      makeFbo(2, 3),
      makeFbo(2),
      makeFbo(4, 5),
      makeFbo(6),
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

  // Exact 5-pass order from src/gpu.asm: [progIdx, fboIdx, sizeKind, mipUnit]
  const passes = [
    [2, 1, 0, 0],
    [3, 2, 0, 0],
    [4, 3, 1, 0],
    [5, 4, 0, 6],
    [6, 5, 0, 0],
  ];

  renderFrame = (n) => {
    const t = n / 60;
    const bloom = +!tube;
    const edit = [9,16,25,34,41,52].find(c => Math.abs(t-c)<.375) || 0;
    for (let layer=0; layer<=(edit?1:0); layer++) {
      for (const [pi, fi, si, mip] of passes) {
        g.bindFramebuffer(fb, fbos[fi]);
        const [vw, vh] = sizes[si];
        g.viewport(0, 0, vw, vh);
        g.useProgram(progs[pi]);
        g.uniform4f(uLoc[pi], w, h, t, edit*4+layer*2+(pi===6?bloom:0));
        if (pi === 3 || (pi === 6 && layer)) {
          g.enable(g.BLEND);
          g.drawArrays(g.TRIANGLES, 0, pi===3?particles*6:3);
          g.disable(g.BLEND);
        } else {
          g.drawArrays(g.TRIANGLES, 0, 3);
        }
        if (mip) {
          g.activeTexture(g.TEXTURE0 + mip);
          g.generateMipmap(t2);
        }
      }
    }
    if (previous) g.deleteSync(previous);
    previous = pending;
    pending = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0);
    g.flush();
  };
}
