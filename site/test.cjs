// Run after build.py. No web server or network access required.
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { pathToFileURL } = require("node:url");
const { createHash } = require("node:crypto");
const demos = require("./catalog.json");
// DEMOS=Sertao,Kintsugi tests those players and the gallery page, but skips
// launching the featured demo from the gallery.
const only = process.env.DEMOS?.split(",");
for (const name of only ?? [])
  assert(demos.some((d) => d.dir === name), "Unknown demo: " + name);
const url = (name) => pathToFileURL(__dirname + "/dist/" + name + ".html").href;

// SHA-256 of each native player's "audio" output, stereo float32 at 48 kHz.
const reference = {
  Perihelion:
    "d102445ebc6034e9ddbdba21576ef5ff9224f037735d9bd57cf7e44945e8f311",
  Sertao: "cee707a04e8c7893d3be03287d22c24bd9188bebf0da3f7271a2f7417bf94346",
  Aquarela: "d0e75225eb66761733545d1765af0d8e25e4f2ff058548f518c0bb52c04eaabc",
  LastLighthouse:
    "6459b81b5908366df64162dc0e62d48ce980fbb1c6bd1af81f17b2fbed522965",
  Carillon: "68b1d5669ea70f947d5699466433c6c57dc6d3bdef23e6e5049e51effa5fb482",
  Palimpsest:
    "b3e38f665b8a90218c5d42abc48b3e169b13010cc153474b81ee89f7f38148ce",
  Hadal: "034b8704e24f6ed9db474ff101a45aba323f020c35a18e0564b46e057a6f03b0",
  LastTrain: "b13032503e00eba84176cdfdcc18e50fbdcee6003ba918fdd9639c8fae1ea8e7",
  PaperTiger:
    "fcfb956b0bace6370d540c6c66bb121758c1e1d4e6ee2f42376495ef6ac70b39",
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
  "6502":
    "5891ffdeaf87b50c7ce2271d754e37b0d85c2d0d3d3ee1fcfa404bb6af8a044e",
  Z80: "688b4239510b94f0160c0fa871b93bf7bbd7d41bfa6cbd873dbd0b885d763f09",
  "68000":
    "b6b47c830076ae66c4ebf5a2b2cc692695b0e49d0418cbc2872134085c2af2fb",
  "65816":
    "f95e50128b59442e503358d9aa307d539985f536011346716c8ad6d178162399",
  Copperlist:
    "1aaf0009baa6006c78e112310ca9a13ba44899bf52881fefe85faa1780090006",
  DotMatrix:
    "e44a0743be10ee0f1d99177865371a23527603b9f0497a7256cf214589fa1fd6",
  Shibuya1994:
    "0953e00457f4e21805416994e9f74da1108377e12e0ab7bbd2e5e6044001591a",
  SIDRaster:
    "1ad975632eac3c49d73aea609deb71fcb28470cb67a90f500083c06826ce1250",
  Oscilloscope:
    "c847c9ce6d83c948194775bac8017658e172626f0cc0336f855ccb5428282026",
  Glassworks:
    "390df4a497d7fed39704f101c85b4975a198f8887769c9e676c88eab8d8d507a",
  Mangue:
    "47a5968c93b2b003d72a5c0a759c02693f621065b64a0969aaa07055012d130a",
  Solaris:
    "77a6073ff5c1363b9332fdf94614c9df6660857f2cb3426b19f818c733bc06ab",
  Kintsugi:
    "94c2096a888fd456e678b49005f10d6bd87c58398e8640eafa6b09a128646ea5",
  Thermocline:
    "148ebda2f56213b83d4f9164368a47b40fe13cdbd13d15f7c66c5fd908b4571b",
  NightShift:
    "cf935144b16735ed888c5a14679d7cc01bb5ba9cb64a68f527dcbc90790453b7",
  InfinitePress:
    "9bed30cf6aca21ea4adc9e2fe1cafa4be2bf3c4e3f6cdf9f06bd9f5039d6a6ad",
};
const base = process.env.SITE_URL;
const target = (name) =>
  base
    ? new URL(name === "index" ? "/" : name + ".html", base).href
    : url(name);
async function checkClock(page) {
  const result = await page.evaluate(() => {
    const rates = [30, 60, 120, 144].map((hz) => {
      const frameAt = frameClock();
      let changed = 0,
        last = 0,
        worst = 0;
      for (let i = 0; i <= 180 * hz; i++) {
        const seconds = i / hz;
        // Quantize audio in 128-sample blocks with alternating callback delay.
        const audio =
          (Math.floor((seconds * 48000 + (i % 2) * 192) / 128) * 128) / 800;
        const frame = frameAt(1000 * seconds, audio);
        if (frame !== last) changed++;
        worst = Math.max(worst, Math.abs(frame - seconds * 60));
        last = frame;
      }
      return [changed, worst <= 0.501];
    });
    const frameAt = frameClock();
    return {
      rates,
      // An interrupted callback stream, a clock correction and a fresh seek.
      jumps: [
        frameAt(0, 15),
        frameAt(5000, 315),
        frameAt(5017, 321),
        frameClock()(5034, 7),
      ],
    };
  });
  assert.deepEqual(result.rates, [
    [5400, true],
    [10800, true],
    [10800, true],
    [10800, true],
  ]);
  assert.deepEqual(result.jumps, [15, 315, 321, 7]);

  // Exercise the actual Web Audio source across wrap, pause and a backwards seek.
  await page.evaluate(() => {
    seek.value = count - 12;
    seek.dispatchEvent(new Event("input"));
    play.click();
  });
  await page.waitForFunction(() => running && current < count / 2);
  await page.click("#play");
  const frozen = await page.evaluate(() => current);
  await page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      ),
  );
  assert.equal(await page.evaluate(() => current), frozen);
  await page.click("#play");
  await page.waitForFunction((n) => current > n, frozen);
  const positions = await page.evaluate(async () => {
    const positions = [];
    for (const n of [900, 60]) {
      seek.value = n;
      seek.dispatchEvent(new Event("input"));
      for (let i = 0; i < 6; i++) await new Promise(requestAnimationFrame);
      positions.push([current, (ctx.currentTime - origin) * 60]);
    }
    play.click();
    return positions;
  });
  for (const [frame, audio] of positions) assert(Math.abs(frame - audio) < 3);
  assert(positions[0][0] > positions[1][0]);
}

async function checkFullscreen(frame, aspect) {
  await frame.click("#full");
  await frame.waitForFunction(() => !!document.fullscreenElement);
  await frame.waitForFunction((ratio) => {
    const box = screenGl.getBoundingClientRect();
    return (
      Math.abs(box.width - Math.min(innerWidth, innerHeight * ratio)) < 1 &&
      Math.abs(box.height - Math.min(innerHeight, innerWidth / ratio)) < 1 &&
      Math.abs(box.x * 2 + box.width - innerWidth) < 1 &&
      Math.abs(box.y * 2 + box.height - innerHeight) < 1
    );
  }, aspect);
  await frame.click("#full");
  await frame.waitForFunction(() => !document.fullscreenElement);
}

async function verify() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME,
    args: process.env.GPU
      ? [
          "--enable-gpu",
          "--use-angle=vulkan",
          "--enable-features=Vulkan",
          "--disable-vulkan-surface",
          "--ignore-gpu-blocklist",
        ]
      : ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  });
  try {
    const page = await browser.newPage({ offline: !base });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("request", (r) => {
      if (r.url().startsWith("blob:")) return;
      if (
        base
          ? new URL(r.url()).origin !== new URL(base).origin
          : !r.url().startsWith("file:")
      )
        errors.push(r.url());
    });
    // A cold shader cache can block a page for more than 20 seconds.
    page.setDefaultTimeout(process.env.GPU ? 60000 : 120000);
    await page.goto(target("index"));
    await page.waitForFunction(() =>
      [...document.images].every((img) => img.naturalWidth > 0),
    );
    assert.equal(await page.locator(".picture").count(), demos.length);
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
    if (!only) {
      await page.click("#launch");
      const frame = page.frameLocator("iframe");
      await frame.locator("#play:enabled").waitFor();
      if ((await frame.locator("#play").textContent()).includes("Play"))
        await frame.locator("#play").click();
      await frame.locator("#stats:not(:empty)").waitFor();
      if (process.env.GPU) {
        await page.setViewportSize({ width: 1920, height: 1080 });
        await checkFullscreen(page.frames()[1], 16 / 9);
      }
      await page.click("#theater button");
      await page.waitForSelector("iframe", { state: "detached" });
    }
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
    for (const d of demos.filter((d) => !only || only.includes(d.dir))) {
      const html = fs.readFileSync(__dirname + "/dist/" + d.dir + ".html");
      assert(html.length <= 65536);
      const wasm = fs.readFileSync(__dirname + "/build/" + d.dir + ".wasm");
      const m = new WebAssembly.Instance(new WebAssembly.Module(wasm), {
        env: { sin: Math.sin, cos: Math.cos },
      }).exports;
      const pcm = Buffer.from(
        m.memory.buffer,
        m.render(),
        48000 * 8 * d.seconds,
      );
      const hash = createHash("sha256").update(pcm).digest("hex");
      // A submission cannot edit this file, so its hash is added on merge.
      if (reference[d.dir]) assert.equal(hash, reference[d.dir]);
      else console.log(d.title, "has no reference audio yet, SHA-256", hash);
      await page.goto(target(d.dir));
      // Packed players unpack themselves first, so inspect the live page.
      await page.waitForSelector("#play");
      assert((await page.content()).includes(wasm.toString("base64")));
      if (d.webgpu) {
        const edition = fs.readFileSync(__dirname + "/dist/" + d.dir + ".webgpu.html");
        assert(edition.length <= 65536);
        await page.goto(target(d.dir + ".webgpu"));
        // Offline without an adapter, the page links to the WebGL 2 edition.
        // Served over HTTP, it opens that edition by itself.
        await page.waitForSelector("#play:enabled, main > a");
        const engine = await page.textContent("#backend");
        if (await page.locator("main > a").count()) {
          assert.equal(
            await page.locator("main > a").getAttribute("href"),
            d.dir + ".html",
          );
        } else if (engine.includes("WebGPU")) {
          await page.click("#play");
          await page.waitForFunction(() => running && current > 1);
          await page.click("#play");
          await page.selectOption("#quality", "540");
          await page.evaluate(() => draw(450));
          assert.deepEqual(
            await page.evaluate(() => [screenGl.width, screenGl.height, current]),
            [960, 540, 450],
          );
        } else {
          assert(base);
          assert.match(engine, /WebGL 2/);
        }
        await page.goto(target(d.dir));
        await page.waitForSelector("#play:enabled");
        assert.match(await page.textContent("#backend"), /WebGL 2/);
      }
      if (d.dir === "Sertao" || d.dir === "Perihelion") {
        await page.waitForFunction(
          () => !play.disabled || errorText.textContent,
        );
        assert.equal(await page.textContent("#errorText"), "");
        const views = await page.evaluate(
          (frames) =>
            frames.map((n) => {
              draw(n);
              const pixels = new Uint8Array(256 * 144 * 4);
              g.readPixels(512, 288, 256, 144, g.RGBA, g.UNSIGNED_BYTE, pixels);
              return new Set(new Uint32Array(pixels.buffer)).size;
            }),
          d.dir === "Sertao"
            ? [2700, 3900]
            : [120, 360, 600, 840, 1080, 1320, 1560, 1800],
        );
        assert(views.every((count) => count > 100));
      }
      if (d.dir === "Carillon") {
        const rows = await page.evaluate(() =>
          [scene, post].map((program) =>
            [8, 24, 32, 88].map(
              (row, i) =>
                g.getUniform(program, uniform(program, "score[" + row + "]"))[
                  i
                ],
            ),
          ),
        );
        assert.deepEqual(rows, [
          [74, 65, 48, 38],
          [74, 65, 48, 38],
        ]);
      }
      if (process.env.GPU && d.dir === "Aquarela")
        await checkFullscreen(page, d.grid[0] / d.grid[1]);
      await page.click("#play");
      await page.waitForFunction(() => running && current > 1);
      if (process.env.GPU) {
        const sizes = await page.evaluate((film) => {
          const audio = source;
          return (film ? [1080, 540, 720] : [1, 4, 3]).map((y) => {
            quality.value = y;
            quality.dispatchEvent(new Event("change"));
            return [
              g.drawingBufferWidth,
              g.drawingBufferHeight,
              running && source === audio,
              g.getError(),
            ];
          });
        }, !!d.film);
        const expected = d.film
          ? [
              [1920, 1080],
              [960, 540],
              [1280, 720],
            ]
          : [1, 4, 3].map((s) => d.grid.map((x) => x * s));
        assert.deepEqual(
          sizes,
          expected.map((pair) => [...pair, true, 0]),
        );
      }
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
      assert(
        (d.dir === "DotMatrix"
          ? result[0] >= 3 && result[0] <= 4
          : result[0] > 5) && result[1] > 5,
      );
      if (!d.film) assert(result[1] > result[0]);
      assert.equal(
        await page.locator("#crt").textContent(),
        d.dir === "Palimpsest" ? "Paper off" : d.film ? "Bloom off" : "CRT on",
      );
      assert.deepEqual(result.slice(2), [0, 600, false, 0, d.seconds * 48000]);
      if (d.dir === "PocketUniverse") await checkClock(page);
      console.log(d.title, html.length, "bytes, audio and playback OK");
    }
    // Simulate 30 fps across both light handoffs, skipping the exact
    // transition frame. Texture unit 4 contains the indirect light map.
    if (!base && process.env.GPU) {
      await page.goto(target("Sertao") + "?eco");
      await page.waitForFunction(() => !play.disabled);
      const refreshes = await page.evaluate(() => {
        const updated = [];
        const generate = g.generateMipmap.bind(g);
        g.generateMipmap = (target) => {
          if (g.getParameter(g.ACTIVE_TEXTURE) === g.TEXTURE4)
            updated.push(current);
          generate(target);
        };
        running = true;
        for (const n of [
          1609, 1611, 1613, 1615, 1617, 3899, 3901, 3903, 3905, 3907, 3909,
          3975, 3977, 3979, 3981,
        ])
          draw(n);
        running = false;
        return updated;
      });
      assert.deepEqual(refreshes, [1609, 1615, 3899, 3901, 3909, 3975, 3979]);
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
verify();
