// The WebGL path runs the same radix-2 butterflies as the compute shader.
// Pack 11 rows of tiles into an atlas, then copy only the visible layers.
function oceanGL(code, hdr, vertex) {
  const field = g.createTexture(),
    array = g.TEXTURE_2D_ARRAY;
  g.activeTexture(g.TEXTURE4);
  g.bindTexture(array, field);
  g.texStorage3D(array, 1, g.RGBA16F, 256, 256, 4);
  g.texParameteri(array, g.TEXTURE_MIN_FILTER, g.LINEAR);
  g.texParameteri(array, g.TEXTURE_MAG_FILTER, g.LINEAR);
  if (!hdr || g.getParameter(g.MAX_TEXTURE_SIZE) < 2816) return null;
  const fft = prog(code, vertex),
    t = g.TEXTURE_2D,
    fb = g.FRAMEBUFFER;
  g.activeTexture(g.TEXTURE5);
  const pages = [0, 1].map(() => {
    const tex = g.createTexture(),
      target = g.createFramebuffer();
    g.bindTexture(t, tex);
    g.texStorage2D(t, 1, g.RGBA16F, 256, 2816);
    g.texParameteri(t, g.TEXTURE_MIN_FILTER, g.NEAREST);
    g.texParameteri(t, g.TEXTURE_MAG_FILTER, g.NEAREST);
    g.bindFramebuffer(fb, target);
    g.framebufferTexture2D(fb, g.COLOR_ATTACHMENT0, t, tex, 0);
    return { tex, target };
  });
  g.useProgram(fft);
  g.uniform1i(g.getUniformLocation(fft, "source"), 5);
  const stage = g.getUniformLocation(fft, "stage"),
    clock = g.getUniformLocation(fft, "clockTime");
  return (time) => {
    g.activeTexture(g.TEXTURE5);
    g.useProgram(fft);
    g.uniform1f(clock, time);
    g.viewport(0, 0, 256, 2816);
    for (let i = 0; i <= 16; i++) {
      g.bindFramebuffer(fb, pages[i & 1].target);
      g.bindTexture(t, pages[1 - (i & 1)].tex);
      if (i === 16) g.viewport(0, 0, 256, 256);
      g.uniform1i(stage, i);
      g.drawArrays(g.TRIANGLES, 0, 3);
      if (i >= 15) {
        g.activeTexture(g.TEXTURE4);
        for (let z = 0; z < (i === 15 ? 3 : 1); z++)
          g.copyTexSubImage3D(
            array,
            0,
            0,
            0,
            i === 15 ? z : 3,
            0,
            z * 256,
            256,
            256,
          );
        g.activeTexture(g.TEXTURE5);
      }
    }
  };
}
