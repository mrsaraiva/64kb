// Resources are independent of WebGL. Request the canvas only after shader
// validation so a failed device or pipeline can fall back on the same page.
async function prepareGPU([noise, sea, cloud, scene, post]) {
  const adapter = await navigator.gpu.requestAdapter({
    powerPreference: "high-performance",
  });
  if (!adapter) throw Error("No WebGPU adapter");
  const d = await adapter.requestDevice();
  d.pushErrorScope("validation");
  const format = navigator.gpu.getPreferredCanvasFormat();
  const module = (code) => d.createShaderModule({ code });
  const vertex = {
    module: module(`
    @vertex fn v(@builtin(vertex_index) i:u32)->Out{
      let p=vec2f(f32((i<<1u)&2u),f32(i&2u));
      return Out(vec4f(p*2.-1.,0.,1.),vec2f(p.x,1.-p.y));
    }
    struct Out{@builtin(position) pos:vec4f,@location(0) uv:vec2f}`),
  };
  const float = "rgba16float";
  const compute = (code) =>
    d.createComputePipelineAsync({
      layout: "auto",
      compute: { module: module(code) },
    });
  const render = (code, ...formats) =>
    d.createRenderPipelineAsync({
      layout: "auto",
      vertex,
      fragment: {
        module: module(code),
        targets: formats.map((format) => ({ format })),
      },
    });
  const [bake, fft, volume, sky, finish] = await Promise.all([
    compute(noise),
    compute(sea),
    render(cloud, float, float),
    render(scene, float),
    render(post, format),
  ]);
  const tex = (size, format, usage, dimension = "2d") =>
    d.createTexture({
      size,
      format,
      dimension,
      usage: usage | GPUTextureUsage.TEXTURE_BINDING,
    });
  const buf = (size, usage) => ({ buffer: d.createBuffer({ size, usage }) });
  const uniform = () =>
    buf(16, GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST);
  function group(pipeline, ...resources) {
    return d.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries: resources.flatMap((resource, binding) =>
        resource ? [{ resource, binding }] : [],
      ),
    });
  }
  function dispatch(encoder, pipeline, bindings, x, y, z = 1) {
    const pass = encoder.beginComputePass();
    pass.setPipeline(pipeline);
    pass.setBindGroup(0, bindings);
    pass.dispatchWorkgroups(x, y, z);
    pass.end();
  }
  const store = GPUTextureUsage.STORAGE_BINDING;
  const [base, detail] = [128, 64].map((n) =>
    tex([n, n, n], "rgba8unorm", store, "3d").createView(),
  );
  const initial = d.createCommandEncoder();
  for (let mode = 0; mode < 2; mode++) {
    const u = uniform(),
      n = 16 >> mode;
    d.queue.writeBuffer(u.buffer, 12, new Int32Array([mode]));
    dispatch(initial, bake, group(bake, u, base, detail), n, n, n * 2);
  }
  d.queue.submit([initial.finish()]);
  const ocean = tex([256, 256, 4], float, store).createView();
  const work = buf(256 * 256 * 11 * 16, GPUBufferUsage.STORAGE);
  const axes = [0, 1, 2].map((axis) => {
    const u = uniform();
    d.queue.writeBuffer(u.buffer, 12, new Int32Array([axis]));
    return [u, group(fft, u, work, ocean)];
  });
  const sceneBuffer = uniform();
  const filter = { magFilter: "linear", minFilter: "linear" };
  const clamp = d.createSampler(filter);
  const wrap = d.createSampler({
    ...filter,
    addressModeU: "repeat",
    addressModeV: "repeat",
    addressModeW: "repeat",
  });
  const cloudGroup = group(
    volume,
    sceneBuffer,
    base,
    detail,
    null,
    null,
    wrap,
    wrap,
  );
  let targets = [],
    skyGroup,
    postGroup,
    views;
  function resize() {
    targets.forEach((t) => t.destroy());
    const target = (j) =>
      tex([w >> j, h >> j], float, GPUTextureUsage.RENDER_ATTACHMENT);
    const shift = compact ? 2 : 1;
    targets = [target(shift), target(shift), target(0)];
    views = targets.map((t) => t.createView());
    skyGroup = group(
      sky,
      sceneBuffer,
      views[0],
      views[1],
      ocean,
      null,
      clamp,
      clamp,
      wrap,
    );
    postGroup = group(finish, sceneBuffer, views[2], null, null, null, clamp);
  }
  resize();
  const error = await d.popErrorScope();
  if (error) throw Error(error.message);
  const canvas = screenGl.getContext("webgpu");
  canvas.configure({ device: d, format, alphaMode: "opaque" });
  resizeTargets = resize;
  backendName = "WebGPU";
  label();
  d.lost.then(() => {
    if (!options.has("gl")) {
      const u = new URL(location);
      u.searchParams.set("gl", "");
      location.replace(u);
    }
  });
  let queued = 0;
  ready = () => queued < 2;
  renderFrame = (n) => {
    const enc = d.createCommandEncoder();
    const data = new Float32Array([w, h, n / 60, 0]);
    new Int32Array(data.buffer)[3] = +!tube;
    d.queue.writeBuffer(sceneBuffer.buffer, 0, data);

    axes.forEach(([u, group], axis) => {
      d.queue.writeBuffer(u.buffer, 8, data.subarray(2, 3));
      dispatch(enc, fft, group, 256, axis === 2 ? 1 : 11);
    });
    function pass(pipeline, bindings, ...outputs) {
      const r = enc.beginRenderPass({
        colorAttachments: outputs.map((view) => ({
          view,
          loadOp: "clear",
          storeOp: "store",
        })),
      });
      r.setPipeline(pipeline);
      r.setBindGroup(0, bindings);
      r.draw(3);
      r.end();
    }
    pass(volume, cloudGroup, views[0], views[1]);
    pass(sky, skyGroup, views[2]);
    pass(finish, postGroup, canvas.getCurrentTexture().createView());
    d.queue.submit([enc.finish()]);
    queued++;
    d.queue.onSubmittedWorkDone().then(() => queued--);
  };
}
