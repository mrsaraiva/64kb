const $ = (id) => document.getElementById(id);
const pad = (n) => String(n).padStart(2, "0");
const duration = (d) => Math.floor(d.seconds / 60) + ":" + pad(d.seconds % 60);
const bytes = (d) => d.bytes.toLocaleString("en-US") + " bytes";

const CATEGORIES = [
  { id: "all", label: "All" },
  { id: "cinematic", label: "3D & Volumetric" },
  { id: "retro-hw", label: "Retro Hardware" },
  { id: "pixel-worlds", label: "Pixel & Chiptune" },
  { id: "graphic-art", label: "Print & Vector" },
];
const CATEGORY_LABEL = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.label]));
const TRACK_LABEL = {
  "pure-asm": "Pure ASM",
  "native-64k": "Native 64K",
  "web-64k": "Web 64K",
};

let active = 0;
let activeCategory = "all";
let activeTrack = "all";
let searchQuery = "";
let apiEnabled = false;
let turnstileSiteKey = "";
const statsMap = new Map();
const votedSet = new Set();

try {
  const saved = JSON.parse(localStorage.getItem("64kb_voted") || "[]");
  if (Array.isArray(saved)) saved.forEach((id) => votedSet.add(id));
} catch {}

function saveVoted() {
  try {
    localStorage.setItem("64kb_voted", JSON.stringify([...votedSet]));
  } catch {}
}

let turnstileScriptPromise = null;
function loadTurnstile() {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (!turnstileScriptPromise) {
    turnstileScriptPromise = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src =
        "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      s.async = true;
      s.onload = () => resolve(window.turnstile);
      s.onerror = () => reject(new Error("Turnstile load failed"));
      document.head.append(s);
    });
  }
  return turnstileScriptPromise;
}

async function getTurnstileToken() {
  if (!turnstileSiteKey) return "";
  const ts = await loadTurnstile();
  const host = $("turnstile-host");
  return new Promise((resolve, reject) => {
    host.replaceChildren();
    const box = document.createElement("div");
    host.append(box);
    const widgetId = ts.render(box, {
      sitekey: turnstileSiteKey,
      execution: "execute",
      appearance: "interaction-only",
      callback: (token) => {
        try {
          ts.remove(widgetId);
        } catch {}
        resolve(token);
      },
      "error-callback": () => {
        try {
          ts.remove(widgetId);
        } catch {}
        reject(new Error("Turnstile verification failed"));
      },
    });
    ts.execute(box);
  });
}

async function fetchRanking() {
  if (!location.protocol.startsWith("http")) return;
  try {
    const res = await fetch("/api/ranking", {
      headers: { accept: "application/json" },
    });
    if (!res.ok) return;
    const ct = res.headers.get("content-type") || "";
    if (!ct.includes("application/json")) return;
    const data = await res.json();
    if (!data || !Array.isArray(data.items)) return;
    apiEnabled = true;
    turnstileSiteKey = data.turnstileSiteKey || "";
    for (const row of data.items) {
      statsMap.set(row.demo_id, {
        votes: Number(row.votes) || 0,
        plays: Number(row.plays) || 0,
      });
    }
    collection();
  } catch {}
}

function recordPlay(d) {
  if (!apiEnabled) return;
  const cur = statsMap.get(d.dir) || { votes: 0, plays: 0 };
  cur.plays += 1;
  statsMap.set(d.dir, cur);
  const payload = JSON.stringify({ demoId: d.dir });
  try {
    if (navigator.sendBeacon) {
      navigator.sendBeacon(
        "/api/play",
        new Blob([payload], { type: "application/json" }),
      );
      return;
    }
  } catch {}
  fetch("/api/play", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: payload,
    keepalive: true,
  }).catch(() => {});
}

async function submitVote(d, btn) {
  if (!apiEnabled || btn.disabled) return;
  if (votedSet.has(d.dir)) return;
  btn.disabled = true;
  btn.classList.add("busy");
  try {
    const turnstileToken = await getTurnstileToken();
    const res = await fetch("/api/vote", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ demoId: d.dir, turnstileToken }),
    });
    if (!res.ok) throw new Error("Vote failed");
    const data = await res.json();
    if (data && data.ok) {
      votedSet.add(d.dir);
      saveVoted();
      statsMap.set(d.dir, {
        votes: Number(data.votes) || 0,
        plays: Number(data.plays) || 0,
      });
      collection();
    }
  } catch {
    btn.disabled = false;
    btn.classList.remove("busy");
  }
}

try {
  const params = new URLSearchParams(location.search);
  const cat = params.get("cat");
  const track = params.get("track");
  const q = params.get("q");
  if (cat && CATEGORY_LABEL[cat]) activeCategory = cat;
  if (track && TRACK_LABEL[track]) activeTrack = track;
  if (q) searchQuery = q.trim();
} catch {}

function syncUrl() {
  try {
    if (location.protocol === "file:") return;
    const url = new URL(location.href);
    if (activeCategory !== "all") url.searchParams.set("cat", activeCategory);
    else url.searchParams.delete("cat");
    if (activeTrack !== "all") url.searchParams.set("track", activeTrack);
    else url.searchParams.delete("track");
    if (searchQuery) url.searchParams.set("q", searchQuery);
    else url.searchParams.delete("q");
    history.replaceState(null, "", url);
  } catch {}
}

function feature(index) {
  active = (index + demos.length) % demos.length;
  const d = demos[active];
  $("art").src = d.dir + "-hero" + d.ext;
  $("title").textContent = d.title;
  $("title").classList.toggle("long", d.title.length > 9);
  const parts = [bytes(d), duration(d), d.genre];
  if (d.track && TRACK_LABEL[d.track]) parts.push(TRACK_LABEL[d.track]);
  $("details").innerHTML = parts.join("<em></em>");
  $("summary").textContent = d.description;
  $("save").href = d.dir + ".html";
  const w4k = $("watch4k");
  if (w4k) {
    if (d.youtube) {
      w4k.href = d.youtube;
      w4k.hidden = false;
    } else {
      w4k.hidden = true;
      w4k.removeAttribute("href");
    }
  }
  $("page").innerHTML =
    pad(active + 1) + " <span>/ " + pad(demos.length) + "</span>";
}

// Ask for an adapter once, when the page opens. Software adapters are slower
// than WebGL 2 on the same machine, and a stalled driver must not block Play.
const hasWebGPU = Promise.race([
  (async () => {
    if (!navigator.gpu || !demos.some((d) => d.webgpu)) return false;
    const adapter = await navigator.gpu.requestAdapter({
      powerPreference: "high-performance",
    });
    if (!adapter) return false;
    return !(adapter.info?.isFallbackAdapter ?? adapter.isFallbackAdapter);
  })().catch(() => false),
  new Promise((resolve) => setTimeout(resolve, 2000, false)),
]);

const theater = $("theater");
async function play(d) {
  recordPlay(d);
  const frame = document.createElement("iframe");
  frame.title = d.title;
  frame.allow = "autoplay";
  frame.allowFullscreen = true;
  theater.append(frame);
  theater.showModal();
  const edition = d.webgpu && (await hasWebGPU) ? ".webgpu.html" : ".html";
  frame.src = d.dir + edition + "#play";
}
function closePlayer() {
  theater.querySelector("iframe")?.remove();
}
theater.oncancel = closePlayer;
theater.querySelector("form").onsubmit = closePlayer;
$("launch").onclick = () => play(demos[active]);
$("info").onclick = () => $("about").showModal();
$("next").onclick = () => feature(active + 1);
$("prev").onclick = () => feature(active - 1);

function matchesQuery(d, q) {
  if (!q) return true;
  const hay = [
    d.title,
    d.dir,
    d.genre,
    d.description,
    CATEGORY_LABEL[d.category] || "",
    TRACK_LABEL[d.track] || "",
    ...(d.tags || []),
  ]
    .join(" ")
    .toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .every((tok) => hay.includes(tok));
}

function renderFilterBars() {
  const catCounts = { all: demos.length };
  const trackCounts = {};
  for (const d of demos) {
    catCounts[d.category] = (catCounts[d.category] || 0) + 1;
    if (d.track) trackCounts[d.track] = (trackCounts[d.track] || 0) + 1;
  }

  $("categories").replaceChildren(
    ...CATEGORIES.map((c) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pill" + (activeCategory === c.id ? " active" : "");
      btn.setAttribute("aria-pressed", String(activeCategory === c.id));
      btn.innerHTML =
        c.label + " <small>" + (catCounts[c.id] || 0) + "</small>";
      btn.onclick = () => {
        activeCategory = c.id;
        syncUrl();
        renderFilterBars();
        collection();
      };
      return btn;
    }),
  );

  const tracks = Object.keys(trackCounts);
  const trackNodes = tracks.map((t) => {
    const isActive = activeTrack === t;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "pill track" + (isActive ? " active" : "");
    btn.setAttribute("aria-pressed", String(isActive));
    btn.title = "Filter by " + (TRACK_LABEL[t] || t) + " track";
    btn.innerHTML =
      (TRACK_LABEL[t] || t) + " <small>" + trackCounts[t] + "</small>";
    btn.onclick = () => {
      activeTrack = isActive ? "all" : t;
      syncUrl();
      renderFilterBars();
      collection();
    };
    return btn;
  });
  $("tracks").replaceChildren(...trackNodes);
}

function collection() {
  const key = $("sort").value;
  const filtered = demos.filter(
    (d) =>
      (activeCategory === "all" || d.category === activeCategory) &&
      (activeTrack === "all" || d.track === activeTrack) &&
      matchesQuery(d, searchQuery),
  );
  const list = filtered.sort((a, b) => {
    if (key === "title") return a.title.localeCompare(b.title);
    if (key === "id") return Number(b.id) - Number(a.id);
    if (key === "votes") {
      const sa = statsMap.get(a.dir) || { votes: 0, plays: 0 };
      const sb = statsMap.get(b.dir) || { votes: 0, plays: 0 };
      return sb.votes - sa.votes || sb.plays - sa.plays || Number(b.id) - Number(a.id);
    }
    return (a[key] || 0) - (b[key] || 0);
  });

  const isFiltered =
    activeCategory !== "all" || activeTrack !== "all" || searchQuery.length > 0;
  $("total").textContent = isFiltered
    ? pad(list.length) + " / " + pad(demos.length)
    : pad(demos.length);
  $("empty").hidden = list.length > 0;

  $("cards").replaceChildren(
    ...list.map((d) => {
      const el = $("card").content.cloneNode(true);
      el.querySelector("img").src = d.dir + "-thumb" + d.ext;
      el.querySelector(".length").textContent = duration(d);
      el.querySelector(".name").textContent = d.title;
      el.querySelector(".picture").setAttribute(
        "aria-label",
        "Play " + d.title,
      );
      el.querySelectorAll(".picture, .name").forEach(
        (b) => (b.onclick = () => play(d)),
      );
      const link = el.querySelector("a");
      link.href = d.dir + ".html";
      link.setAttribute("aria-label", "Download " + d.title);

      const st = statsMap.get(d.dir) || { votes: 0, plays: 0 };
      const voteBtn = el.querySelector(".vote-btn");
      if (apiEnabled && voteBtn) {
        voteBtn.hidden = false;
        voteBtn.querySelector(".vote-count").textContent = String(st.votes);
        const isVoted = votedSet.has(d.dir);
        voteBtn.classList.toggle("voted", isVoted);
        voteBtn.setAttribute("aria-pressed", String(isVoted));
        voteBtn.setAttribute(
          "aria-label",
          (isVoted ? "Voted for " : "Vote for ") + d.title,
        );
        voteBtn.onclick = () => submitVote(d, voteBtn);
      }

      const metaParts = [bytes(d), d.genre];
      if (apiEnabled && st.plays > 0) {
        metaParts.push(st.plays.toLocaleString("en-US") + " plays");
      }
      el.querySelector(".meta").innerHTML = metaParts.join("<em></em>");

      const chips = el.querySelector(".chips");
      if (d.category && CATEGORY_LABEL[d.category]) {
        const catBtn = document.createElement("button");
        catBtn.type = "button";
        catBtn.className = "chip";
        catBtn.textContent = CATEGORY_LABEL[d.category];
        catBtn.onclick = () => {
          activeCategory = d.category;
          syncUrl();
          renderFilterBars();
          collection();
        };
        chips.append(catBtn);
      }
      if (d.track && TRACK_LABEL[d.track]) {
        const trk = document.createElement("span");
        trk.className = "chip track-chip";
        trk.textContent = TRACK_LABEL[d.track];
        if (d.nativeBytes) {
          trk.title =
            "Native Linux x86-64 ELF: " +
            d.nativeBytes.toLocaleString("en-US") +
            " bytes";
        }
        chips.append(trk);
      }
      if (d.youtube) {
        const yt = document.createElement("a");
        yt.className = "chip yt-chip";
        yt.href = d.youtube;
        yt.target = "_blank";
        yt.rel = "noopener noreferrer";
        yt.textContent = "▶ Watch in 4K";
        yt.setAttribute("aria-label", "Watch " + d.title + " in 4K on YouTube");
        chips.append(yt);
      }

      if (d.warning) {
        const warning = document.createElement("small");
        warning.textContent = d.warning;
        el.querySelector("article").append(warning);
      }
      return el;
    }),
  );
}

$("search").value = searchQuery;
$("search").oninput = (e) => {
  searchQuery = e.target.value.trim();
  syncUrl();
  collection();
};
$("reset-filters").onclick = () => {
  activeCategory = "all";
  activeTrack = "all";
  searchQuery = "";
  $("search").value = "";
  syncUrl();
  renderFilterBars();
  collection();
};
document.addEventListener("keydown", (e) => {
  if (
    e.key === "/" &&
    document.activeElement.tagName !== "INPUT" &&
    !document.querySelector("dialog[open]")
  ) {
    e.preventDefault();
    $("search").focus();
  }
});

$("sort").onchange = collection;
feature(0);
renderFilterBars();
collection();
fetchRanking();
