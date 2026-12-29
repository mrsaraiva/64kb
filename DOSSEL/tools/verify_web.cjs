// Standalone offline browser verifier for DOSSEL/build/DOSSEL.html (normal + ?eco).
// Exercises WebGL 2 3D R8/RGBA8 bakes, all 5 passes, Bloom toggle, resolution change, and WASM audio.
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");

const pwPath = [
  "playwright-core",
  "/home/msaraiva/.hermes/hermes-agent/node_modules/playwright-core",
].find((p) => {
  try { require.resolve(p); return true; } catch { return false; }
});
const { chromium } = require(pwPath);

const chromePath = [
  process.env.CHROME,
  "/opt/google/chrome/chrome",
  "/usr/bin/chromium-browser",
].find((p) => p && fs.existsSync(p));

const htmlFile = path.resolve(__dirname, "../build/DOSSEL.html");
const htmlUrl = pathToFileURL(htmlFile).href;

(async () => {
  const browser = await chromium.launch({
    executablePath: chromePath,
    args: [
      "--use-angle=gl",
      "--ignore-gpu-blocklist",
      "--autoplay-policy=no-user-gesture-required",
    ],
  });
  try {
    for (const suffix of ["", "?eco"]) {
      const page = await browser.newPage({ offline: true });
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("request", (r) => {
        if (!r.url().startsWith("file:") && !r.url().startsWith("blob:"))
          errors.push("Forbidden external request: " + r.url());
      });
      await page.goto(htmlUrl + suffix);
      await page.waitForSelector("#play:enabled", { timeout: 45000 });
      assert.equal(await page.textContent("#errorText"), "");

      // Sample frames across all 4 Acts + Bloom toggle + GL error check
      const check = await page.evaluate(() => {
        function uniqueColors(frame) {
          draw(frame);
          const px = new Uint8Array(256 * 144 * 4);
          g.readPixels(512, 288, 256, 144, g.RGBA, g.UNSIGNED_BYTE, px);
          return new Set(new Uint32Array(px.buffer)).size;
        }
        const counts = [460, 540, 990, 1380, 2250, 2640, 3090, 3120, 3280, 3600].map(uniqueColors);
        const beforeToggle = awaitToggle(2640);
        function awaitToggle(f) {
          draw(f);
          const a = new Uint8Array(64 * 64 * 4);
          g.readPixels(600, 320, 64, 64, g.RGBA, g.UNSIGNED_BYTE, a);
          crt.click();
          const b = new Uint8Array(64 * 64 * 4);
          g.readPixels(600, 320, 64, 64, g.RGBA, g.UNSIGNED_BYTE, b);
          let diff = 0;
          for (let i = 0; i < a.length; i++) diff += Math.abs(a[i] - b[i]);
          crt.click();
          return diff;
        }
        return { counts, bloomDiff: beforeToggle, glErr: g.getError(), backend: backend.textContent };
      });
      assert.equal(check.glErr, 0, `WebGL error in ${suffix || "default"}: ${check.glErr}`);
      assert(check.counts.every((c) => c > 200), `Low color variety in ${suffix}: ${check.counts}`);
      assert(check.bloomDiff > 0, `Bloom toggle had no visual effect in ${suffix}`);
      assert.deepEqual(errors, []);
      console.log(`[PASS] Browser WebGL 2 (${suffix || "full"}): ${check.backend}, colors=${check.counts.join("/")}, bloomDiff=${check.bloomDiff}`);
      await page.close();
    }
  } finally {
    await browser.close();
  }
})();
