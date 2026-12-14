const $ = (id) => document.getElementById(id);
const pad = (n) => String(n).padStart(2, "0");
const duration = (d) => Math.floor(d.seconds / 60) + ":" + pad(d.seconds % 60);
const bytes = (d) => d.bytes.toLocaleString("en-US") + " bytes";
let active = 0;

function feature(index) {
  active = (index + demos.length) % demos.length;
  const d = demos[active];
  $("art").src = d.dir + "-hero" + d.ext;
  $("title").textContent = d.title;
  $("title").classList.toggle("long", d.title.length > 9);
  $("details").innerHTML = [bytes(d), duration(d), d.genre].join("<em></em>");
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
$("total").textContent = pad(demos.length);
function collection() {
  const key = $("sort").value;
  const list = [...demos].sort((a, b) =>
    key === "title"
      ? a.title.localeCompare(b.title)
      : key === "id"
        ? b.id - a.id
        : a[key] - b[key],
  );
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
      el.querySelectorAll("button").forEach((b) => (b.onclick = () => play(d)));
      const link = el.querySelector("a");
      link.href = d.dir + ".html";
      link.setAttribute("aria-label", "Download " + d.title);
      el.querySelector(".meta").innerHTML = bytes(d) + "<em></em>" + d.genre;
      if (d.warning) {
        const warning = document.createElement("small");
        warning.textContent = d.warning;
        el.querySelector("article").append(warning);
      }
      return el;
    }),
  );
}
$("sort").onchange = collection;
feature(0);
collection();
