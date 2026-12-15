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
  $("page").innerHTML =
    pad(active + 1) + " <span>/ " + pad(demos.length) + "</span>";
}

const theater = $("theater");
function play(d) {
  const frame = document.createElement("iframe");
  frame.title = d.title;
  frame.allow = "autoplay";
  frame.allowFullscreen = true;
  frame.src = d.dir + ".html#play";
  theater.append(frame);
  theater.showModal();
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
  const list = filtered.sort((a, b) =>
    key === "title"
      ? a.title.localeCompare(b.title)
      : key === "id"
        ? Number(b.id) - Number(a.id)
        : (a[key] || 0) - (b[key] || 0),
  );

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
      el.querySelector(".meta").innerHTML = bytes(d) + "<em></em>" + d.genre;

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
