// Shared by both editions. Each one supplies prepare() and ready().
const options = new URLSearchParams(location.search);
const compact = options.has("eco");
let renderFrame;
async function loadDemo() {
  play.disabled = seek.disabled = crt.disabled = true;
  stats.textContent = "Preparing…";
  try {
    await prepare();
    crt.onclick = () => {
      tube = !tube;
      crt.textContent = tube ? "Bloom off" : "Bloom on";
      crt.setAttribute("aria-pressed", !tube);
      draw(displayed);
    };
    play.disabled = seek.disabled = crt.disabled = false;
    stats.textContent = "";
    showCover();
  } catch (err) {
    stats.textContent = "";
    errorText.textContent = err.message;
  }
}
