// Run after build.py. No web server or network access required.
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { pathToFileURL } = require("node:url");
const { createHash } = require("node:crypto");
const demos = require("./catalog.json");
const url = (name) => pathToFileURL(__dirname + "/dist/" + name + ".html").href;

// SHA-256 of each native player's "audio" output, stereo float32 at 48 kHz.
const reference = {
  Nocturne: "4cdb0355b8103d02265827aeb56313dfb4fc903b1fd4ef0f40b928dd7123114e",
  FloatingKingdom:
    "5a3658a9ea885e789fab469e362fc1fddfa52bcd1abd0b316ff9539afc8db5d6",
  MemoryCard:
    "67ca2203e45bf3ce5a78a7c44ee8ca80e7ff20a524f45cfeea36536661e16ec6",
  Redline: "ce7755aba14fa62fe35e12612fabe1831cb268be15f795b47f03624810d5948a",
  AfterHours:
    "ceed972ef5a38ffd53a377d536a3ee534d06655a0d08c76586825b137c8ad29a",
  PocketUniverse:
    "8ed624a53a3fefac192916b502b8b36fe8dfcb60fca2126ba7873765b6425167",
};
async function verify() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME,
    args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  });
  try {
    const page = await browser.newPage({ offline: true });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("request", (r) => {
      if (!r.url().startsWith("file:")) errors.push(r.url());
    });
    page.setDefaultTimeout(8000);
    await page.goto(url("index"));
    await page.selectOption("#sort", "bytes");
    assert.equal(
      await page.locator(".name").first().textContent(),
      demos
        .slice()
        .sort(
          (a, b) =>
            fs.statSync(new URL(url(a.dir))).size -
            fs.statSync(new URL(url(b.dir))).size,
        )[0].title,
    );
    await page.click("#info");
    await page.keyboard.press("Escape");
    await page.click("#launch");
    const frame = page.frameLocator("iframe");
    await frame.locator("#play").waitFor();
    if ((await frame.locator("#play").textContent()).includes("Play"))
      await frame.locator("#play").click();
    await frame.locator("#stats:not(:empty)").waitFor();
    await page.click("#theater button");
    await page.waitForSelector("iframe", { state: "detached" });
    await page.setViewportSize({ width: 390, height: 844 });
    for (const d of demos) {
      assert.equal(await page.textContent("h1"), d.title);
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      await page.click("#next");
    }
    for (const d of demos) {
      const html = fs.readFileSync(__dirname + "/dist/" + d.dir + ".html");
      assert(html.length <= 65536);
      const wasm = fs.readFileSync(__dirname + "/build/" + d.dir + ".wasm");
      assert(html.includes(wasm.toString("base64")));
      const m = new WebAssembly.Instance(new WebAssembly.Module(wasm), {
        env: { sin: Math.sin },
      }).exports;
      const pcm = Buffer.from(
        m.memory.buffer,
        m.render(),
        48000 * 8 * d.seconds,
      );
      assert.equal(
        createHash("sha256").update(pcm).digest("hex"),
        reference[d.dir],
      );
      await page.goto(url(d.dir));
      await page.click("#play");
      await page.waitForFunction(() => current > 1);
      await page.click("#play");
      await page.click("#mute");
      const result = await page.evaluate(() => {
        seek.value = 600;
        seek.dispatchEvent(new Event("input"));
        function colors() {
          const pixels = new Uint8Array(screenGl.width * screenGl.height * 4);
          g.readPixels(
            0,
            0,
            screenGl.width,
            screenGl.height,
            g.RGBA,
            g.UNSIGNED_BYTE,
            pixels,
          );
          return new Set(new Uint32Array(pixels.buffer)).size;
        }
        const pixel = colors();
        crt.click();
        return [
          pixel,
          colors(),
          g.getError(),
          current,
          running,
          gain.gain.value,
          track.length,
        ];
      });
      assert(result[0] > 5 && result[1] > result[0]);
      assert.deepEqual(result.slice(2), [0, 600, false, 0, d.seconds * 48000]);
      console.log(d.title, html.length, "bytes, audio and offline playback OK");
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
verify();
