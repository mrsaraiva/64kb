function ready() {
  return true;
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
  const [vert, frag] = await new Response(raw).json();
  const program = prog(frag, vert);
  const uFrame = g.getUniformLocation(program, "uFrame");
  const uRes = g.getUniformLocation(program, "uRes");
  const uBloom = g.getUniformLocation(program, "uBloom");
  g.bindVertexArray(g.createVertexArray());
  renderFrame = (n) => {
    g.bindFramebuffer(g.FRAMEBUFFER, null);
    g.viewport(0, 0, w, h);
    g.useProgram(program);
    g.uniform1i(uFrame, n);
    g.uniform2f(uRes, w, h);
    g.uniform1i(uBloom, +!tube);
    g.drawArrays(g.TRIANGLES, 0, 3);
  };
  crt.onclick = () => {
    tube = !tube;
    crt.textContent = tube ? "Bloom off" : "Bloom on";
    crt.setAttribute("aria-pressed", !tube);
    draw(current);
  };
}
