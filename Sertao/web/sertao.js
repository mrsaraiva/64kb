// Keep GLSL compressed until the page opens. The synth and controls remain
// available without fetching modules, textures or audio.
const options = new URLSearchParams(location.search);
const compact = options.has("eco");
let pending, previous;
function ready() {
  const wait = compact ? previous : pending;
  return !wait || g.getSyncParameter(wait, g.SYNC_STATUS) === g.SIGNALED;
}
let renderFrame;
async function loadTerrain() {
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
  const [screen, shade, finish, geometry, bake] = await new Response(
    raw,
  ).json();
  const hdr =
    g.getExtension("EXT_color_buffer_float") ||
    g.getExtension("EXT_color_buffer_half_float");
  const tex = g.TEXTURE_2D,
    fb = g.FRAMEBUFFER;
  // RGBA8 cannot store signed height. Encode it across the light volume
  // and retain the magnitude of the circle of confusion in the camera pass.
  const material = hdr
    ? shade
    : shade
        .replaceAll("atlas(p).z);return;", ".5+.5*atlas(p).z/spanGI);return;")
        .replace("sampleGI.a-point.z", "((sampleGI.a*2.-1.)*spanGI)-point.z")
        .replace("hit.a-q.z", "((hit.a*2.-1.)*spanGI)-q.z")
        .replace(
          "mid-.5*(q.z+hit.a)",
          "(mid*2.-1.)*spanGI-.5*(q.z+(hit.a*2.-1.)*spanGI)",
        )
        .replace("coc*(dist-focus)/dist", "abs(coc*(dist-focus)/dist)");
  // Sample the same spiral with 12 taps. Scale the occlusion and
  // radiance weights by 32/12 to preserve their integrated strength.
  const lightingShader = compact
    ? material
        .replace("i<32;", "i<12;")
        .replace("+.5)/32.", "+.5)/12.")
        .replace(".066*block", ".176*block")
        .replace(".21*fade", ".56*fade")
    : material;
  const scene = prog(lightingShader, geometry),
    post = prog(finish, screen);
  const depth = prog("#version 300 es\nvoid main(){}", geometry);
  const uniform = (shader, key) => g.getUniformLocation(shader, key);
  function samplers(program, names) {
    g.useProgram(program);
    for (const [key, unit] of Object.entries(names))
      g.uniform1i(uniform(program, key), unit);
  }
  samplers(scene, { matter: 6, shade: 0, indirect: 4 });
  samplers(post, { img: 1, depth: 2 });
  function target(unit, x, y, levels, format) {
    const target = g.createFramebuffer();
    g.bindFramebuffer(fb, target);
    function attachment(index, kind, type, levels, filter) {
      const texture = g.createTexture();
      g.activeTexture(g.TEXTURE0 + index);
      g.bindTexture(tex, texture);
      g.texStorage2D(tex, levels, type, x, y);
      g.texParameteri(tex, g.TEXTURE_MIN_FILTER, filter);
      if (filter === g.NEAREST)
        g.texParameteri(tex, g.TEXTURE_MAG_FILTER, filter);
      if (unit !== 6)
        for (const key of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T])
          g.texParameteri(tex, key, g.CLAMP_TO_EDGE);
      g.framebufferTexture2D(fb, kind, tex, texture, 0);
      return texture;
    }
    if (unit !== 6)
      attachment(
        unit ? unit + 1 : 0,
        g.DEPTH_ATTACHMENT,
        g.DEPTH_COMPONENT32F,
        1,
        unit ? g.NEAREST : g.LINEAR,
      );
    let image;
    if (!unit) {
      g.texParameteri(tex, g.TEXTURE_COMPARE_MODE, g.COMPARE_REF_TO_TEXTURE);
      g.texParameteri(tex, g.TEXTURE_COMPARE_FUNC, g.LEQUAL);
      g.drawBuffers([g.NONE]);
      g.readBuffer(g.NONE);
    } else
      image = attachment(
        unit,
        g.COLOR_ATTACHMENT0,
        format,
        levels,
        g.LINEAR_MIPMAP_LINEAR,
      );
    if (g.checkFramebufferStatus(fb) !== g.FRAMEBUFFER_COMPLETE)
      throw Error("Framebuffer unavailable");
    return { unit, target, image, x, y };
  }
  const format = hdr ? g.RGBA16F : g.RGBA8;
  const shadow = target(0, 2048, 2048);
  const side = compact ? 512 : 1024;
  const bounce = target(4, side, side, 5, format);
  let main = target(1, w, h, 8, format);
  const surface = target(6, 2048, 2048, 12, g.RGBA8);
  g.viewport(0, 0, surface.x, surface.y);
  g.useProgram(prog(bake, screen));
  g.drawArrays(g.TRIANGLES, 0, 3);
  g.generateMipmap(tex);
  // Each grid shares its vertices between adjacent triangles and across passes.
  const buffers = new Map();
  function grid([id, x, y, num]) {
    const key = x * 65536 + y;
    if (!buffers.has(key)) {
      const data = new Uint32Array(x * y * 6);
      for (let j = 0; j < x * y; j++) {
        const a = j + Math.floor(j / x),
          b = a + x + 1;
        data.set([a, a + 1, b, b, a + 1, b + 1], 6 * j);
      }
      const buffer = g.createBuffer();
      g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, buffer);
      g.bufferData(g.ELEMENT_ARRAY_BUFFER, data, g.STATIC_DRAW);
      buffers.set(key, buffer);
    }
    return { id, x, y, num, buffer: buffers.get(key) };
  }
  const [wide, close] = GRIDS.map((set) => set.map(grid));
  // Keep timing queries off the render path unless requested. Read results
  // asynchronously and discard the entire batch if the GPU clock resets.
  const profile = options.has("profile");
  const timer = profile && g.getExtension("EXT_disjoint_timer_query_webgl2");
  const queries = [];
  let measuring = false,
    nextSample = 0;
  function sample() {
    if (!timer) return;
    const reset = g.getParameter(timer.GPU_DISJOINT_EXT);
    while (queries.length) {
      const [name, q] = queries[0];
      if (!reset && !g.getQueryParameter(q, g.QUERY_RESULT_AVAILABLE)) break;
      if (!reset) {
        const ms = g.getQueryParameter(q, g.QUERY_RESULT) / 1e6;
        times[name] = ms.toFixed(2);
      }
      queries.shift();
      g.deleteQuery(q);
    }
    const now = performance.now();
    measuring = now >= nextSample && !queries.length;
    if (measuring) {
      nextSample = now + 500;
      backend.textContent =
        (compact ? "Eco · " : "") +
        Object.entries(times)
          .map(([k, v]) => k + " " + v)
          .join(" · ") +
        " ms";
    }
  }
  const times = {};
  if (profile && !timer) backend.textContent = "GPU timers unavailable";
  function begin(name) {
    if (!measuring) return;
    const q = g.createQuery();
    queries.push([name, q]);
    g.beginQuery(timer.TIME_ELAPSED_EXT, q);
  }
  function end() {
    if (measuring) g.endQuery(timer.TIME_ELAPSED_EXT);
  }

  // The first seven cactus stems and the first eighteen boulders have
  // their own close-range meshes. Keep those intact in their hero shots.
  function landscape(detail) {
    const sizes = {
      0: [220, 170],
      1: [64, 32],
      65: [188, 84],
      3: [5, 3],
      63: [48, 28],
      4: [3, 2],
      5: [5, 6],
      6: [4, 4],
      7: [3, 2],
      8: [3, 1],
      9: [2, 2],
      40: [2, 4],
      10: [24, 25],
      64: [48, 68],
      25: [3, 2],
      23: [3, 1],
      24: [2, 2],
      29: [3, 1],
      39: [3, 2],
      31: [5, 3],
    };
    return wide.flatMap(({ id, x, y, num }) => {
      const cactus = detail === 1;
      if (!detail && [26, 30, 35, 62].includes(id)) return [];
      if (!cactus && (id === 20 || id === 33)) return [];
      if (cactus && (id === 64 || id === 20 || id === 33))
        return [grid([id, x, y, num])];
      if (detail === 2 && id === 63) return [grid([id, x, y, num])];
      return [grid([id, ...(sizes[id] || [x, y]), num])];
    });
  }
  const lights = compact ? landscape(0) : wide;
  const spines = compact ? landscape(1) : wide;
  const plains = compact ? landscape(2) : wide;
  function pipeline(program, pass, { unit, target, image, x, y }) {
    const res = uniform(program, "res"),
      stage = uniform(program, "pass"),
      mesh = uniform(program, "mesh");
    return (n, objects) => {
      g.bindFramebuffer(fb, target);
      g.viewport(0, 0, x, y);
      g.clear(g.DEPTH_BUFFER_BIT | g.COLOR_BUFFER_BIT);
      g.useProgram(program);
      g.uniform1i(stage, pass);
      g.uniform3i(res, n, w, h);
      // Avoid sampling the light map while it is attached for writing.
      if (pass === 1) g.uniform1i(uniform(scene, "indirect"), 6);
      if (pass === 2) g.uniform1i(uniform(scene, "indirect"), 4);
      for (const { id, x, y, num, buffer } of objects) {
        if (pass !== 2 && id >= 80) break;
        if (pass !== 2 && (id === 1 || id === 65)) continue; // distant hills outside the light volumes
        g.uniform3i(mesh, id, x, y);
        g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, buffer);
        g.drawElementsInstanced(g.TRIANGLES, x * y * 6, g.UNSIGNED_INT, 0, num);
      }
      if (image) {
        g.activeTexture(g.TEXTURE0 + unit);
        g.generateMipmap(tex);
      }
    };
  }
  const cast = pipeline(depth, 0, shadow),
    illuminate = pipeline(scene, 1, bounce);
  let paint = pipeline(scene, 2, main);
  resizeTargets = () => {
    release(main.target);
    main = target(1, w, h, 8, format);
    paint = pipeline(scene, 2, main);
  };
  // Radiance is stored in world space. Reuse it for adjacent frames,
  // but refresh on seeks, changes of scale, and the sun/moon handoff.
  // geometry.vert switches at normalized sun.y < -0.12. In the 60 Hz
  // web timeline (tap=0) the moon takes over at 26.90s until 66.30s.
  const moonlit = (frame) => frame >= 1614 && frame < 3978;
  // Eco counts rendered frames, with a 300 ms ceiling on stale light.
  let reuse = 0,
    lightFrame = -10,
    lightSet;
  seek.addEventListener(
    "input",
    () => {
      lightSet = null;
    },
    true,
  );
  renderFrame = (n) => {
    sample();
    const macro = n >= 2700 && n < 3900;
    const cactus = (n >= 540 && n < 1140) || (n >= 3900 && n < 4440);
    const objects = macro ? close : cactus ? spines : plains;
    const lighting = macro ? close : lights;
    g.enable(g.DEPTH_TEST);
    begin("shadow");
    cast(n, lighting);
    end();
    if (
      !running ||
      objects !== lightSet ||
      n <= lightFrame ||
      (compact ? reuse >= 3 || n - lightFrame >= 18 : n - lightFrame >= 4) ||
      moonlit(n) !== moonlit(lightFrame)
    ) {
      begin("GI");
      illuminate(n, lighting);
      end();
      reuse = 0;
      lightFrame = n;
      lightSet = objects;
    } else {
      reuse++;
      if (measuring) times.GI = "skip";
    }
    begin("camera");
    paint(n, objects);
    end();
    begin("post");
    g.disable(g.DEPTH_TEST);
    g.bindFramebuffer(fb, null);
    g.useProgram(post);
    g.uniform3i(uniform(post, "res"), n, w, h);
    g.uniform1i(uniform(post, "bloom"), +!tube);
    g.drawArrays(g.TRIANGLES, 0, 3);
    end();
    // Allow the next draw while one frame is still on the GPU.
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
