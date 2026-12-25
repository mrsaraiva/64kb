// Runs the lava field and its light pyramid in a bare WebGL 2 page, then
// compares glow() with the exact integral over the field at 32 points.
// Needs playwright-core and Chrome; run make first.
const { chromium } = require("playwright-core");
const fs = require("node:fs");

const root = __dirname + "/../";
const read = (name) => fs.readFileSync(root + name, "utf8");
const common = read("build/events.glsl") + read("shaders/common.glsl");
const head = (io) =>
  "#version 300 es\nprecision highp float;precision highp int;precision highp sampler3D;\n#define IO " + io + "\n";
const web = (source) =>
  source.replace(/layout\((location|binding)=\d+\)\s*uniform/g, "uniform");
const shaders = {
  vertex: head("out") + web(common + read("shaders/quad.vert")),
  field: head("in") + web(common + read("shaders/field.frag")),
  glow: head("in") + web(common + read("shaders/glow.frag")),
  points: head("in") + web(common) +
    "uniform vec3 Q[32];out vec4 o;void main(){vec3 q=Q[int(gl_FragCoord.x)];o=glow(q.xz,q.y);}",
};

function run({ shaders, time }) {
  const gl = document.createElement("canvas").getContext("webgl2");
  if (!gl.getExtension("EXT_color_buffer_float")) throw Error("No float targets");
  gl.getExtension("OES_texture_float_linear");
  const program = (fragment) => {
    const p = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, shaders.vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, source);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
    return p;
  };
  const texture = (w, h, format, levels) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, levels, format, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, levels > 1 ? gl.LINEAR_MIPMAP_LINEAR : gl.NEAREST);
    return t;
  };
  const target = (...textures) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, gl.createFramebuffer());
    textures.forEach((t, i) =>
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0));
    gl.drawBuffers(textures.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw Error("Bad target");
  };
  const N = 512, state = texture(N, N, gl.RGBA16F, 1), light = texture(N, N, gl.RGBA16F, 10);
  target(state, light);
  let p = program(shaders.field);
  gl.useProgram(p);
  gl.uniform4f(gl.getUniformLocation(p, "U"), 1280, 720, time, 0);
  gl.viewport(0, 0, N, N);
  gl.bindTexture(gl.TEXTURE_2D, null);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.readBuffer(gl.COLOR_ATTACHMENT1);
  const L = new Float32Array(N * N * 4);
  gl.readPixels(0, 0, N, N, gl.RGBA, gl.FLOAT, L);
  gl.bindTexture(gl.TEXTURE_2D, light);
  gl.generateMipmap(gl.TEXTURE_2D);

  const draw = (fragment, input, w, h, ...outputs) => {
    target(...outputs);
    const p = program(fragment);
    gl.useProgram(p);
    // One sampler per unit; the ones left unbound are never read here.
    ["t_state", "t_light", "t_glow"].forEach((name, unit) => {
      gl.uniform1i(gl.getUniformLocation(p, name), unit);
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, input[name] ?? null);
    });
    gl.uniform4f(gl.getUniformLocation(p, "U"), 1280, 720, time, 0);
    gl.uniform3fv(gl.getUniformLocation(p, "Q"), points.flat());
    gl.viewport(0, 0, w, h);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  // Plume samples: over the fissure and beside it, 8 to 80 m up.
  const points = [];
  for (const y of [8, 16, 32, 80])
    for (let i = 0; i < 8; i++) points.push([[0, 6, -8, 14, 0, 20, -14, 4][i], y, -70 + 20 * i]);
  const air = texture(512, 128, gl.RGBA16F, 1);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  draw(shaders.glow, { t_state: state, t_light: light }, 512, 128, air);
  draw(shaders.points, { t_glow: air }, 32, 1, texture(32, 1, gl.RGBA32F, 1));
  const got = new Float32Array(32 * 4);
  gl.readPixels(0, 0, 32, 1, gl.RGBA, gl.FLOAT, got);
  if (gl.getError()) throw Error("GL error");
  return points.map(([x, y, z], i) => {
    let exact = 0;
    for (let b = 0; b < N; b++)
      for (let a = 0; a < N; a++) {
        const dx = (a + 0.5) / 2 - 128 - x, dz = (b + 0.5) / 2 - 128 - z;
        exact += L[4 * (b * N + a)] * y * 0.25 / (2 * Math.PI * (dx * dx + dz * dz + y * y) ** 1.5);
      }
    return { x, y, z, exact, pyramid: got[4 * i] };
  });
}

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME,
    args: ["--use-angle=" + (process.env.GPU ? "vulkan" : "swiftshader"), "--enable-unsafe-swiftshader"],
  });
  const page = await browser.newPage();
  const rows = await page.evaluate(run, { shaders, time: 44 });
  await browser.close();
  const errors = rows.map((r) => r.pyramid / r.exact - 1);
  const mean = errors.reduce((s, e) => s + Math.abs(e), 0) / 32;
  for (const y of [8, 16, 32, 80]) {
    const e = errors.filter((_, i) => rows[i].y === y).map(Math.abs);
    console.log(`${y} m: mean ${(12.5 * e.reduce((a, b) => a + b)).toFixed(1)}%, worst ${(100 * Math.max(...e)).toFixed(1)}%`);
  }
  if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify(rows));
  const worst = Math.max(...errors.map(Math.abs));
  console.log(`WebGL 2 passes compiled and ran. Pyramid error at 32 points: mean ${(100 * mean).toFixed(1)}%, worst ${(100 * worst).toFixed(1)}%`);
  process.exitCode = worst > 0.1 ? 1 : 0;
})();
