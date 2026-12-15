// WebGL 2 renderer for Kintsugi (64 KiB standalone edition)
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
  const [shQuad, shRay, shPartV, shPartF, shBloom, shPost] = await new Response(raw).json();

  const extFloat = g.getExtension("EXT_color_buffer_float");
  const extHalf = g.getExtension("EXT_color_buffer_half_float");
  g.getExtension("OES_texture_float_linear");
  g.getExtension("OES_texture_half_float_linear");

  const hasF32 = !!extFloat;
  const hasF16 = !!(extFloat || extHalf);

  // Fallback depth encoding when R32F color attachment is unavailable
  const raySrc = hasF32
    ? shRay
    : shRay.replace("oDist=outDist;", "oDist=outDist/16.0;");
  const partFSrc = hasF32
    ? shPartF
    : shPartF.replace(
        "float sceneDist=texelFetch(uDepthTex,ivec2(gl_FragCoord.xy),0).r;",
        "float sceneDist=texelFetch(uDepthTex,ivec2(gl_FragCoord.xy),0).r*16.0;"
      );
  const postSrc = hasF32
    ? shPost
    : shPost.replace(
        "float dist=texture(uDepthTex,vUV).r;",
        "float dist=texture(uDepthTex,vUV).r*16.0;"
      );

  const progRay = prog(raySrc, shQuad);
  const progPart = prog(partFSrc, shPartV);
  const progBloom = prog(shBloom, shQuad);
  const progPost = prog(postSrc, shQuad);

  for (const p of [progRay, progPart, progPost]) {
    const idx = g.getUniformBlockIndex(p, "SceneUBO");
    if (idx !== g.INVALID_INDEX) g.uniformBlockBinding(p, idx, 0);
  }
  const uModeLoc = g.getUniformLocation(progBloom, "uMode");
  const uBloomOnLoc = g.getUniformLocation(progPost, "uBloomOn");

  g.useProgram(progPart);
  g.uniform1i(g.getUniformLocation(progPart, "uDepthTex"), 0);
  g.useProgram(progBloom);
  g.uniform1i(g.getUniformLocation(progBloom, "uTex"), 0);
  g.useProgram(progPost);
  g.uniform1i(g.getUniformLocation(progPost, "uHdrTex"), 0);
  g.uniform1i(g.getUniformLocation(progPost, "uBloomTex"), 1);
  g.uniform1i(g.getUniformLocation(progPost, "uDepthTex"), 2);

  const vao = g.createVertexArray();
  g.bindVertexArray(vao);

  const uboBuf = new ArrayBuffer(4448);
  const uboF = new Float32Array(uboBuf);
  const uboI = new Int32Array(uboBuf);
  const uboGL = g.createBuffer();
  g.bindBuffer(g.UNIFORM_BUFFER, uboGL);
  g.bufferData(g.UNIFORM_BUFFER, uboBuf.byteLength, g.DYNAMIC_DRAW);
  g.bindBufferBase(g.UNIFORM_BUFFER, 0, uboGL);

  const hdrFmt = hasF16 ? [g.RGBA16F, g.RGBA, g.HALF_FLOAT] : [g.RGBA8, g.RGBA, g.UNSIGNED_BYTE];
  const depthFmt = hasF32
    ? [g.R32F, g.RED, g.FLOAT]
    : hasF16
    ? [g.RGBA16F, g.RGBA, g.HALF_FLOAT]
    : [g.RGBA8, g.RGBA, g.UNSIGNED_BYTE];

  function makeTex(tw, th, [intFmt, fmt, typ], filt) {
    const t = g.createTexture();
    g.bindTexture(g.TEXTURE_2D, t);
    g.texImage2D(g.TEXTURE_2D, 0, intFmt, tw, th, 0, fmt, typ, null);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, filt);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, filt);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
    return t;
  }

  function makeFbo(texList) {
    const f = g.createFramebuffer();
    g.bindFramebuffer(g.FRAMEBUFFER, f);
    for (let i = 0; i < texList.length; i++) {
      g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0 + i, g.TEXTURE_2D, texList[i], 0);
    }
    if (g.checkFramebufferStatus(g.FRAMEBUFFER) !== g.FRAMEBUFFER_COMPLETE) {
      throw Error("Framebuffer unavailable");
    }
    return f;
  }

  let texHdr, texDepth, texBloomA, texBloomB;
  let fboHdrMRT, fboHdrColor, fboBloomA, fboBloomB;
  let bw = 0, bh = 0;

  function allocTargets() {
    texHdr = makeTex(w, h, hdrFmt, g.LINEAR);
    texDepth = makeTex(w, h, depthFmt, g.NEAREST);
    fboHdrMRT = makeFbo([texHdr, texDepth]);
    fboHdrColor = makeFbo([texHdr]);
    bw = Math.max(1, w >> 1);
    bh = Math.max(1, h >> 1);
    texBloomA = makeTex(bw, bh, hdrFmt, g.LINEAR);
    fboBloomA = makeFbo([texBloomA]);
    texBloomB = makeTex(bw, bh, hdrFmt, g.LINEAR);
    fboBloomB = makeFbo([texBloomB]);
  }
  allocTargets();

  resizeTargets = () => {
    for (const f of [fboHdrMRT, fboHdrColor, fboBloomA, fboBloomB]) g.deleteFramebuffer(f);
    for (const t of [texHdr, texDepth, texBloomA, texBloomB]) g.deleteTexture(t);
    allocTargets();
  };

  // --- CPU Scene & 28-Shard Voronoi Topology (exact match with src/scene.c) ---
  const NUM_SHARDS = 28;
  const MAX_NBRS = 12;
  const NUM_FIL = 24;
  let rng = 0x5a17c0de;
  function frand01() {
    rng = (Math.imul(rng, 747796405) + 2891336453) >>> 0;
    let w0 = ((rng >>> ((rng >>> 28) + 4)) ^ rng) >>> 0;
    w0 = Math.imul(w0, 277803737) >>> 0;
    w0 = ((w0 >>> 22) ^ w0) >>> 0;
    return (w0 & 0x00ffffff) / 16777216;
  }
  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (e0, e1, x) => {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };
  const smootherstep = (e0, e1, x) => {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * t * (t * (t * 6 - 15) + 10);
  };
  const smin = (a, b, k) => {
    const m = clamp(0.5 + (0.5 * (b - a)) / k, 0, 1);
    return lerp(b, a, m) - k * m * (1 - m);
  };
  const norm3 = (v) => {
    const l = Math.hypot(v[0], v[1], v[2]);
    return l > 1e-7 ? [v[0] / l, v[1] / l, v[2] / l] : [0, 1, 0];
  };
  const qAxisAngle = (ax, ang) => {
    const a = norm3(ax);
    const s = Math.sin(ang * 0.5);
    return [a[0] * s, a[1] * s, a[2] * s, Math.cos(ang * 0.5)];
  };
  const qMul = (a, b) => [
    a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
    a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
    a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
  ];
  const qRot = (q, v) => {
    const ux = q[0], uy = q[1], uz = q[2], qw = q[3];
    const vx = v[0], vy = v[1], vz = v[2];
    const uvx = uy * vz - uz * vy;
    const uvy = uz * vx - ux * vz;
    const uvz = ux * vy - uy * vx;
    const uuvx = uy * uvz - uz * uvy;
    const uuvy = uz * uvx - ux * uvz;
    const uuvz = ux * uvy - uy * uvx;
    return [
      vx + 2 * (qw * uvx + uuvx),
      vy + 2 * (qw * uvy + uuvy),
      vz + 2 * (qw * uvz + uuvz),
    ];
  };

  function sdSegTaper2D(px, py, ax, ay, ta, bx, by, tb) {
    const pax = px - ax, pay = py - ay;
    const bax = bx - ax, bay = by - ay;
    const den = bax * bax + bay * bay;
    const h = clamp((pax * bax + pay * bay) / (den > 1e-8 ? den : 1e-8), 0, 1);
    return Math.hypot(pax - bax * h, pay - bay * h) - lerp(ta, tb, h);
  }

  const PR = [0.0, 0.25, 0.485, 0.695, 0.765, 0.735];
  const PY = [0.11, 0.12, 0.215, 0.425, 0.655, 0.845];
  const PT = [0.042, 0.04, 0.036, 0.033, 0.03, 0.025];

  function sdBowlCPU(x, y, z) {
    const r = Math.hypot(x, z);
    const ang = Math.atan2(z, x);
    const rWarp = 1 + 0.018 * Math.sin(2 * ang + 0.6) + 0.01 * Math.cos(3 * ang - 1.1);
    const yLip = 0.016 * Math.sin(3 * ang + 0.4) + 0.008 * Math.cos(5 * ang - 0.8);
    const rp = r / rWarp;
    const yp = y - yLip * smoothstep(0.45, 0.86, y);
    let d = 1e6;
    for (let i = 0; i < 5; i++) {
      const ds = sdSegTaper2D(rp, yp, PR[i], PY[i], PT[i], PR[i + 1], PY[i + 1], PT[i + 1]);
      d = i === 0 ? ds : smin(d, ds, 0.048);
    }
    const dk = sdSegTaper2D(rp, yp, 0.3, 0.082, 0.03, 0.3, 0.028, 0.028);
    d = smin(d, dk, 0.02);
    return Math.max(d, -y);
  }

  const gSeed = new Array(NUM_SHARDS);
  gSeed[0] = [0.02, 0.08, -0.01];
  for (let i = 0; i < 6; i++) {
    const a = (i * 2 * Math.PI) / 6 + 0.25 + (frand01() - 0.5) * 0.3;
    const r = 0.5 + (frand01() - 0.5) * 0.04;
    const y = 0.23 + (frand01() - 0.5) * 0.07;
    gSeed[1 + i] = [r * Math.cos(a), y, r * Math.sin(a)];
  }
  for (let i = 0; i < 10; i++) {
    const a = (i * 2 * Math.PI) / 10 + 0.55 + (frand01() - 0.5) * 0.24;
    const r = 0.72 + (frand01() - 0.5) * 0.05;
    const y = 0.49 + (frand01() - 0.5) * 0.11;
    gSeed[7 + i] = [r * Math.cos(a), y, r * Math.sin(a)];
  }
  for (let i = 0; i < 11; i++) {
    const a = (i * 2 * Math.PI) / 11 + 0.12 + (frand01() - 0.5) * 0.26;
    const r = 0.74 + (frand01() - 0.5) * 0.05;
    const y = 0.76 + (frand01() - 0.5) * 0.09;
    gSeed[17 + i] = [r * Math.cos(a), y, r * Math.sin(a)];
  }

  const comSum = Array.from({ length: NUM_SHARDS }, () => [0, 0, 0]);
  const comCnt = new Int32Array(NUM_SHARDS);
  const pairCnt = new Int32Array(NUM_SHARDS * NUM_SHARDS);
  const pairSum = new Float64Array(NUM_SHARDS * NUM_SHARDS * 3);

  for (let y = 0; y <= 0.9; y += 0.024) {
    for (let z = -0.85; z <= 0.85; z += 0.024) {
      for (let x = -0.85; x <= 0.85; x += 0.024) {
        if (x * x + z * z > 0.74) continue;
        if (sdBowlCPU(x, y, z) > 0.015) continue;
        const qwx = x + 0.038 * (Math.sin(y * 7.3 + z * 6.1) + 0.45 * Math.cos(x * 13.7 - y * 11.3));
        const qwy = y + 0.038 * (Math.sin(z * 8.1 - x * 5.7) + 0.45 * Math.cos(y * 12.9 + z * 10.7));
        const qwz = z + 0.038 * (Math.sin(x * 6.7 + y * 7.9) + 0.45 * Math.cos(z * 14.3 - x * 9.9));
        let id1 = 0, id2 = 1, d1 = 1e9, d2 = 1e9;
        for (let i = 0; i < NUM_SHARDS; i++) {
          const s = gSeed[i];
          const dx = qwx - s[0], dy = qwy - s[1], dz = qwz - s[2];
          const dist2 = dx * dx + dy * dy + dz * dz;
          if (dist2 < d1) {
            d2 = d1; id2 = id1;
            d1 = dist2; id1 = i;
          } else if (dist2 < d2) {
            d2 = dist2; id2 = i;
          }
        }
        comSum[id1][0] += x; comSum[id1][1] += y; comSum[id1][2] += z;
        comCnt[id1]++;
        if (Math.sqrt(d2) - Math.sqrt(d1) < 0.048) {
          const a = id1 < id2 ? id1 : id2;
          const b = id1 < id2 ? id2 : id1;
          const idx = a * NUM_SHARDS + b;
          pairCnt[idx]++;
          pairSum[idx * 3 + 0] += x;
          pairSum[idx * 3 + 1] += y;
          pairSum[idx * 3 + 2] += z;
        }
      }
    }
  }

  const gCom = new Array(NUM_SHARDS);
  const gBoundR = new Float32Array(NUM_SHARDS);
  for (let i = 0; i < NUM_SHARDS; i++) {
    gCom[i] = comCnt[i] > 0
      ? [comSum[i][0] / comCnt[i], comSum[i][1] / comCnt[i], comSum[i][2] / comCnt[i]]
      : gSeed[i].slice();
    gBoundR[i] = 0.12;
  }

  for (let y = 0; y <= 0.9; y += 0.028) {
    for (let z = -0.85; z <= 0.85; z += 0.028) {
      for (let x = -0.85; x <= 0.85; x += 0.028) {
        if (x * x + z * z > 0.74) continue;
        if (sdBowlCPU(x, y, z) > 0.025) continue;
        const qwx = x + 0.038 * (Math.sin(y * 7.3 + z * 6.1) + 0.45 * Math.cos(x * 13.7 - y * 11.3));
        const qwy = y + 0.038 * (Math.sin(z * 8.1 - x * 5.7) + 0.45 * Math.cos(y * 12.9 + z * 10.7));
        const qwz = z + 0.038 * (Math.sin(x * 6.7 + y * 7.9) + 0.45 * Math.cos(z * 14.3 - x * 9.9));
        let id1 = 0, d1 = 1e9;
        for (let i = 0; i < NUM_SHARDS; i++) {
          const s = gSeed[i];
          const dx = qwx - s[0], dy = qwy - s[1], dz = qwz - s[2];
          const dist2 = dx * dx + dy * dy + dz * dz;
          if (dist2 < d1) { d1 = dist2; id1 = i; }
        }
        const c = gCom[id1];
        const dc = Math.hypot(x - c[0], y - c[1], z - c[2]);
        if (dc > gBoundR[id1]) gBoundR[id1] = dc;
      }
    }
  }
  for (let i = 0; i < NUM_SHARDS; i++) gBoundR[i] += 0.045;

  const gNbrs = new Int32Array(NUM_SHARDS * MAX_NBRS);
  for (let i = 0; i < NUM_SHARDS; i++) {
    const used = new Uint8Array(NUM_SHARDS);
    used[i] = 1;
    let ncnt = 0;
    for (let pass = 0; pass < MAX_NBRS; pass++) {
      let bestJ = -1, bestCnt = 0;
      for (let j = 0; j < NUM_SHARDS; j++) {
        if (used[j]) continue;
        const a = i < j ? i : j, b = i < j ? j : i;
        const cnt = pairCnt[a * NUM_SHARDS + b];
        if (cnt > bestCnt) { bestCnt = cnt; bestJ = j; }
      }
      if (bestJ < 0) break;
      gNbrs[i * MAX_NBRS + ncnt++] = bestJ;
      used[bestJ] = 1;
    }
    while (ncnt < MAX_NBRS) {
      let bestJ = -1, bestD = 1e9;
      for (let j = 0; j < NUM_SHARDS; j++) {
        if (used[j]) continue;
        const d = Math.hypot(gSeed[j][0] - gCom[i][0], gSeed[j][1] - gCom[i][1], gSeed[j][2] - gCom[i][2]);
        if (d < bestD) { bestD = d; bestJ = j; }
      }
      if (bestJ < 0) break;
      gNbrs[i * MAX_NBRS + ncnt++] = bestJ;
      used[bestJ] = 1;
    }
  }

  const cands = [];
  for (let a = 0; a < NUM_SHARDS; a++) {
    for (let b = a + 1; b < NUM_SHARDS; b++) {
      const idx = a * NUM_SHARDS + b;
      if (pairCnt[idx] >= 6) {
        cands.push({
          a, b, cnt: pairCnt[idx],
          pt: [pairSum[idx * 3] / pairCnt[idx], pairSum[idx * 3 + 1] / pairCnt[idx], pairSum[idx * 3 + 2] / pairCnt[idx]],
        });
      }
    }
  }
  cands.sort((u, v) => v.cnt - u.cnt);
  const shardDeg = new Int32Array(NUM_SHARDS);
  const gFilA = [], gFilB = [], gFilPt = [];
  for (let pass = 0; pass < 2 && gFilA.length < NUM_FIL; pass++) {
    for (let i = 0; i < cands.length && gFilA.length < NUM_FIL; i++) {
      const { a, b, pt } = cands[i];
      if (pass === 0 && (shardDeg[a] >= 2 || shardDeg[b] >= 2)) continue;
      if (gFilA.some((fa, k) => fa === a && gFilB[k] === b)) continue;
      gFilA.push(a); gFilB.push(b); gFilPt.push(pt);
      shardDeg[a]++; shardDeg[b]++;
    }
  }

  const gExpDir = new Array(NUM_SHARDS);
  const gRotAxis = new Array(NUM_SHARDS);
  const gRotAng = new Float32Array(NUM_SHARDS);
  const gHRank = new Float32Array(NUM_SHARDS);
  for (let i = 0; i < NUM_SHARDS; i++) {
    const c = gCom[i];
    const radial = Math.hypot(c[0], c[2]);
    const radDir = radial > 0.05 ? [c[0] / radial, 0, c[2] / radial] : [0, 1, 0];
    const hNorm = clamp(c[1] / 0.85, 0, 1);
    gHRank[i] = hNorm;
    if (i === 0) {
      gExpDir[i] = [0.01, 0.025, -0.01];
      gRotAxis[i] = norm3([0.6, 0.2, 0.8]);
      gRotAng[i] = 0.05;
    } else {
      const tierAmp = 0.38 + 0.78 * Math.pow(hNorm, 0.85) + (frand01() - 0.5) * 0.18;
      const lift = 0.12 + 0.56 * hNorm + (frand01() - 0.3) * 0.12;
      const ga = i * 2.3999632;
      const swirl = (frand01() - 0.5) * 0.3;
      gExpDir[i] = [
        radDir[0] * tierAmp - radDir[2] * swirl,
        lift,
        radDir[2] * tierAmp + radDir[0] * swirl,
      ];
      gRotAxis[i] = norm3([
        Math.cos(ga) * 0.7 + (frand01() - 0.5) * 0.6,
        Math.sin(ga * 1.3) * 0.5 + (frand01() - 0.5) * 0.5,
        Math.sin(ga) * 0.7 + (frand01() - 0.5) * 0.6,
      ]);
      const mag = 0.4 + (0.45 + 0.75 * frand01()) * hNorm;
      gRotAng[i] = mag * (i & 1 ? 1 : -1);
    }
  }

  for (let i = 0; i < NUM_SHARDS; i++) {
    for (let k = 0; k < MAX_NBRS; k++) {
      uboI[536 + i * MAX_NBRS + k] = gNbrs[i * MAX_NBRS + k];
    }
  }

  function evalScene(frame) {
    const t = frame / 60;
    const aspect = w / h;
    let masterFade = 1;
    if (frame <= 0 || frame >= 4319) masterFade = 0;
    else if (t < 2.2) masterFade = smoothstep(0.02, 2.2, t);
    else if (t > 69.2) masterFade = 1 - smoothstep(69.2, 71.9, t);

    let bowlYaw = 0;
    if (t < 16) bowlYaw = 0.16 * t - 0.04 * smoothstep(12, 16, t);
    else if (t < 55.5) bowlYaw = 0.16 * 16 - 0.04 + 0.03 * smoothstep(16, 55.5, t);
    else bowlYaw = 0.16 * 16 - 0.04 + 0.03 + 0.13 * (t - 55.5);
    const qBowl = qAxisAngle([0, 1, 0], bowlYaw);

    const uExp = clamp((t - 16) / 20.5, 0, 1);
    let globalExp = 0;
    if (t > 16) {
      const normDen = Math.pow(1 / 1.08, 0.52);
      globalExp = (Math.pow(uExp / (uExp + 0.08), 0.52) / normDen) * smoothstep(16, 16.12, t);
    }
    const anyExploded = globalExp > 1e-5 && t < 55.2 ? 1 : 0;

    const shardPosW = new Array(NUM_SHARDS);
    const shardQuatW = new Array(NUM_SHARDS);

    for (let i = 0; i < NUM_SHARDS; i++) {
      const hr = gHRank[i];
      const tStart = 37.2 + 4.4 * hr;
      const tEnd = 46.8 + 7.6 * hr;
      const sReasm = smootherstep(tStart, tEnd, t);
      const E = globalExp * (1 - sReasm);
      const spiral = 0.14 * Math.sin(Math.PI * sReasm) * (1 - 0.7 * (i === 0 ? 1 : 0));
      const com = gCom[i];
      const tang = norm3([-com[2], 0, com[0] + 1e-4]);
      const floatBob = 0.025 * Math.sin(t * 0.45 + i * 1.3) * E;
      const localOff = [
        gExpDir[i][0] * E + tang[0] * spiral,
        gExpDir[i][1] * E + tang[1] * spiral + floatBob,
        gExpDir[i][2] * E + tang[2] * spiral,
      ];
      const rw = qRot(qBowl, com);
      const ow = qRot(qBowl, localOff);
      const pw = [rw[0] + ow[0], rw[1] + ow[1], rw[2] + ow[2]];
      const qw = qMul(qBowl, qAxisAngle(gRotAxis[i], gRotAng[i] * E));

      const veinProg = smoothstep(35.8 + (1 - hr) * 1.5, 41 + hr * 3, t);
      let seatPulse = t < tStart ? 0 : smoothstep(tStart + 1.5, tEnd - 0.5, t) * Math.exp(-Math.max(0, t - tEnd) * 0.65);
      const wakeGlow = 0.28 * smoothstep(35.8, 38.5, t) * (1 - smoothstep(48, 55.5, t));
      let hot = clamp(wakeGlow + 0.62 * seatPulse, 0, 0.85);
      if (t >= 56) hot *= Math.exp(-(t - 56) * 1.4);

      shardPosW[i] = pw;
      shardQuatW[i] = qw;

      uboF.set([pw[0], pw[1], pw[2], gBoundR[i]], 24 + i * 4);
      uboF.set(qw, 152 + i * 4);
      uboF.set([gSeed[i][0], gSeed[i][1], gSeed[i][2], veinProg], 280 + i * 4);
      uboF.set([com[0], com[1], com[2], hot], 408 + i * 4);
    }

    for (let k = 0; k < gFilA.length; k++) {
      const a = gFilA[k], b = gFilB[k], pt = gFilPt[k];
      const rA = qRot(shardQuatW[a], [pt[0] - gCom[a][0], pt[1] - gCom[a][1], pt[2] - gCom[a][2]]);
      const rB = qRot(shardQuatW[b], [pt[0] - gCom[b][0], pt[1] - gCom[b][1], pt[2] - gCom[b][2]]);
      const pA = [shardPosW[a][0] + rA[0], shardPosW[a][1] + rA[1], shardPosW[a][2] + rA[2]];
      const pB = [shardPosW[b][0] + rB[0], shardPosW[b][1] + rB[1], shardPosW[b][2] + rB[2]];
      const gap = Math.hypot(pA[0] - pB[0], pA[1] - pB[1], pA[2] - pB[2]);
      const timeA = smoothstep(35.8, 38.6, t) * (1 - smoothstep(52.5, 54.8, t));
      const alpha = timeA * smoothstep(0.012, 0.065, gap);
      const sag = 0.08 * Math.min(gap, 1) * (1 - 0.5 * smoothstep(42, 52, t));
      uboF.set([pA[0], pA[1], pA[2], alpha], 920 + k * 4);
      uboF.set([pB[0], pB[1], pB[2], sag], 1016 + k * 4);
    }

    let camAngle, camDist, camY, targetY, fovDeg;
    if (t < 16) {
      const u = smootherstep(0, 16, t);
      camAngle = 0.45 + 0.35 * u;
      camDist = lerp(2.85, 2.22, u);
      camY = lerp(0.76, 0.96, u);
      targetY = lerp(0.38, 0.44, u);
      fovDeg = lerp(38, 34, u);
    } else if (t < 36) {
      const u = smootherstep(16, 36, t);
      const bz = smoothstep(16, 18.2, t);
      camAngle = 0.8 + 1.05 * u;
      camDist = lerp(2.22, 4.25, bz) + 0.2 * Math.sin(u * Math.PI);
      camY = lerp(0.96, 1.42, u);
      targetY = lerp(0.44, 0.62, smoothstep(16, 24, t));
      fovDeg = lerp(34, 41.5, bz);
    } else if (t < 56) {
      const u = smootherstep(36, 56, t);
      const zu = smootherstep(38.5, 56, t);
      camAngle = 1.85 + 1.1 * u;
      camDist = lerp(4.25, 2.38, zu);
      camY = lerp(1.42, 0.92, u);
      targetY = lerp(0.62, 0.36, u);
      fovDeg = lerp(41.5, 34.5, zu);
    } else {
      const u = smootherstep(56, 72, t);
      camAngle = 2.95 + 0.85 * u;
      camDist = lerp(2.38, 2.16, u);
      camY = lerp(0.92, 0.84, u);
      targetY = lerp(0.36, 0.32, u);
      fovDeg = lerp(34.5, 31.5, u);
    }

    const shakeEnv = t >= 16 && t < 16.65 ? Math.exp(-(t - 16) * 9) : 0;
    const eye = [
      camDist * Math.cos(camAngle) + 0.018 * shakeEnv * Math.sin(t * 78),
      camY + 0.022 * shakeEnv * Math.cos(t * 94),
      camDist * Math.sin(camAngle) + 0.012 * shakeEnv * Math.sin(t * 62),
    ];
    const fwd = norm3([-eye[0], targetY - eye[1], -eye[2]]);
    const right = norm3([fwd[2] * -1, 0, fwd[0]]); // cross(fwd, [0,1,0]) = [-fwd.z, 0, fwd.x]
    const up = [
      right[1] * fwd[2] - right[2] * fwd[1],
      right[2] * fwd[0] - right[0] * fwd[2],
      right[0] * fwd[1] - right[1] * fwd[0],
    ];
    const tanHalf = Math.tan((fovDeg * Math.PI) / 360);

    const impactFlash = t >= 16 && t < 16.3 ? Math.exp(-(t - 16) * 16) : 0;
    const hairline = smoothstep(12.8, 15.95, t) * (1 - smoothstep(16, 16.3, t));
    const dustAmt = smoothstep(16, 17.5, t) * (1 - smoothstep(52, 56.8, t));
    const goldMelt = smoothstep(35.5, 40, t) * (1 - smoothstep(53.5, 58, t));
    const titleAlpha = smoothstep(59.8, 62, t) * (1 - smoothstep(67.2, 69.5, t));

    uboF.set([t, frame, globalExp, goldMelt], 0);
    uboF.set([eye[0], eye[1], eye[2], tanHalf], 4);
    uboF.set([fwd[0], fwd[1], fwd[2], aspect], 8);
    uboF.set([right[0], right[1], right[2], masterFade], 12);
    uboF.set([up[0], up[1], up[2], titleAlpha], 16);
    uboF.set([impactFlash, hairline, dustAmt, anyExploded], 20);
  }

  renderFrame = (n) => {
    evalScene(n);
    g.bindBuffer(g.UNIFORM_BUFFER, uboGL);
    g.bufferSubData(g.UNIFORM_BUFFER, 0, uboF);
    g.bindVertexArray(vao);

    // Pass 1: Raymarch -> HDR + Depth MRT
    g.bindFramebuffer(g.FRAMEBUFFER, fboHdrMRT);
    g.drawBuffers([g.COLOR_ATTACHMENT0, g.COLOR_ATTACHMENT1]);
    g.viewport(0, 0, w, h);
    g.disable(g.BLEND);
    g.useProgram(progRay);
    g.drawArrays(g.TRIANGLES, 0, 3);

    // Pass 2: Occluded 3D particles -> fboHdrColor (no feedback loop on texDepth!)
    g.bindFramebuffer(g.FRAMEBUFFER, fboHdrColor);
    g.drawBuffers([g.COLOR_ATTACHMENT0]);
    g.enable(g.BLEND);
    g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
    g.activeTexture(g.TEXTURE0);
    g.bindTexture(g.TEXTURE_2D, texDepth);
    g.useProgram(progPart);
    g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, 900);
    g.disable(g.BLEND);

    // Pass 3: Bloom extract + separable Gaussian blur
    g.viewport(0, 0, bw, bh);
    g.useProgram(progBloom);
    g.bindFramebuffer(g.FRAMEBUFFER, fboBloomA);
    g.bindTexture(g.TEXTURE_2D, texHdr);
    g.uniform1i(uModeLoc, 0);
    g.drawArrays(g.TRIANGLES, 0, 3);

    g.bindFramebuffer(g.FRAMEBUFFER, fboBloomB);
    g.bindTexture(g.TEXTURE_2D, texBloomA);
    g.uniform1i(uModeLoc, 1);
    g.drawArrays(g.TRIANGLES, 0, 3);

    g.bindFramebuffer(g.FRAMEBUFFER, fboBloomA);
    g.bindTexture(g.TEXTURE_2D, texBloomB);
    g.uniform1i(uModeLoc, 2);
    g.drawArrays(g.TRIANGLES, 0, 3);

    // Pass 4: Post-process + Bloom toggle + ACES + KINTSUGI title + Fade
    g.bindFramebuffer(g.FRAMEBUFFER, null);
    g.viewport(0, 0, w, h);
    g.useProgram(progPost);
    g.activeTexture(g.TEXTURE0);
    g.bindTexture(g.TEXTURE_2D, texHdr);
    g.activeTexture(g.TEXTURE1);
    g.bindTexture(g.TEXTURE_2D, texBloomA);
    g.activeTexture(g.TEXTURE2);
    g.bindTexture(g.TEXTURE_2D, texDepth);
    g.uniform1i(uBloomOnLoc, +!tube);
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
