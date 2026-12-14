const scene = prog(f),
  post = prog(p),
  frame = g.getUniformLocation(scene, "frame"),
  res = g.getUniformLocation(post, "res");
g.useProgram(post);
let targets = ["cel", "past"].map((n, i) => {
  g.activeTexture(g.TEXTURE0 + i);
  let tex = g.createTexture();
  g.bindTexture(g.TEXTURE_2D, tex);
  g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA8, w, h);
  for (let key of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T])
    g.texParameteri(g.TEXTURE_2D, key, g.CLAMP_TO_EDGE);
  g.uniform1i(g.getUniformLocation(post, n), i);
  let fb = g.createFramebuffer();
  g.bindFramebuffer(g.FRAMEBUFFER, fb);
  g.framebufferTexture2D(
    g.FRAMEBUFFER,
    g.COLOR_ATTACHMENT0,
    g.TEXTURE_2D,
    tex,
    0,
  );
  return fb;
});
function renderFrame(n) {
  g.useProgram(scene);
  g.viewport(0, 0, w, h);
  for (let i = +tube; i >= 0; i--) {
    g.bindFramebuffer(g.FRAMEBUFFER, targets[i]);
    g.uniform1i(frame, (n - i + count) % count);
    g.drawArrays(4, 0, 3);
  }
  g.bindFramebuffer(g.FRAMEBUFFER, null);
  g.viewport(0, 0, screenGl.width, screenGl.height);
  g.useProgram(post);
  g.uniform3i(res, +tube, screenGl.width, screenGl.height);
  g.drawArrays(4, 0, 3);
}
crt.onclick = () => {
  tube = !tube;
  crt.textContent = tube ? "CRT on" : "CRT off";
  crt.setAttribute("aria-pressed", tube);
  draw(current);
};

function ready() {
  return true;
}
