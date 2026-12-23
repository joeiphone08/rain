const $ = (s) => document.querySelector(s);
const icons = {
  drop: "M12 2C10 6 4 11 4 15a8 8 0 0 0 16 0C20 11 14 6 12 2ZM8 15q0 3 3 4",
  waves: "M3 8q3 -3 9 0t9 0M3 13q3 -3 9 0t9 0M3 18q3 -3 9 0t9 0",
  eye: "M2 12Q12 -4 22 12Q12 28 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  full: "M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6",
  left: "M15 6l-6 6 6 6",
  right: "M9 6l6 6-6 6",
  up: "M7 14l5-5 5 5",
  play: "M7 4L20 12 7 20Z",
  pause: "M6 5h3v14H6ZM15 5h3v14h-3Z",
  rain: "M5 14a4 4 0 0 1 1-8 6 6 0 0 1 11 1 4 4 0 0 1 2 8M9 13l-2 5m6-3-2 6m6-8-2 5",
  bolt: "M14 2L4 14h7l-1 8 10-12h-7Z",
  moon: "M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12Z",
};
function icon(el, name) {
  el.innerHTML =
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    icons[name] +
    '"/></svg>';
}
document.querySelectorAll("i").forEach((el) => icon(el, el.dataset.icon));
const rain = $("#rain"),
  thunder = $("#thunder"),
  play = $("#play"),
  motion = $("#motion");
const loop = new Audio("rain.mp3");
loop.loop = true;
const clips = [
  "thunder",
  "clean-thunder-69077",
  "peals-of-thunder-191992",
  "thunder-sounds-long-73277",
  "thunderstorm-ambiance-191991",
].map((name) => new Audio("thunderSound/" + name + ".mp3"));
let playing = false,
  storm,
  deadline = 0,
  flash = 0,
  scene = 0;
let moving = !matchMedia("(prefers-reduced-motion: reduce)").matches;
function schedule(first = false) {
  clearTimeout(storm);
  storm = setTimeout(
    () => {
      if (!playing) return;
      if (thunder.valueAsNumber && clips.every((a) => a.paused)) {
        const clip = clips[Math.floor(Math.random() * clips.length)];
        clip.currentTime = 0;
        clip
          .play()
          .then(() => (flash = performance.now()))
          .catch(() => ($("p").textContent = "Thunder audio unavailable"));
      }
      schedule();
    },
    first ? 4500 : 23000 + Math.random() * 27000,
  );
}
function setPlaying(on) {
  playing = on;
  play.setAttribute("aria-label", on ? "Pause" : "Play");
  icon(play.firstElementChild, on ? "pause" : "play");
  if (on) {
    $("p").textContent = "";
    loop.play().catch((error) => {
      if (error.name === "AbortError") return;
      setPlaying(false);
      $("p").textContent = "Could not play rain. Try again.";
    });
    schedule(true);
  } else {
    clearTimeout(storm);
    for (const a of [loop, ...clips]) a.pause();
  }
}
play.onclick = () => setPlaying(!playing);
for (const input of [rain, thunder]) {
  input.oninput = () => {
    const level = input.value + "%";
    input.style.setProperty("--v", level);
    input.previousElementSibling.value = level;
    for (const a of input === rain ? [loop] : clips)
      a.volume = input.valueAsNumber / 100;
  };
  input.oninput();
}
const choices = $("#choices"),
  timer = $("#timer");
function menu(open) {
  choices.hidden = !open;
  timer.setAttribute("aria-expanded", open);
}
timer.onclick = () => menu(choices.hidden);
function countdown() {
  if (deadline && Date.now() >= deadline) {
    deadline = 0;
    setPlaying(false);
  }
  const seconds = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
  $("small").textContent = deadline
    ? Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0")
    : "Off";
}
for (const m of [15, 30, 45, 60, 90, 0]) {
  const btn = document.createElement("button");
  btn.textContent = m ? m + " minutes" : "Off";
  btn.onclick = () => {
    deadline = m ? Date.now() + 60000 * m : 0;
    if (m && !playing) setPlaying(true);
    countdown();
    menu(false);
    timer.focus();
  };
  choices.append(btn);
}
setInterval(countdown, 1000);
document.addEventListener("click", (e) => {
  if (!e.target.closest(".timer")) menu(false);
  if (!e.target.closest("button")) document.body.classList.remove("quiet");
});
$("#focusMode").onclick = () => document.body.classList.add("quiet");
const full = $("#full");
if (!document.fullscreenEnabled) full.style.display = "none";
function fullscreen() {
  if (document.fullscreenElement) document.exitFullscreen();
  else if (document.fullscreenEnabled)
    document.documentElement.requestFullscreen();
}
full.onclick = fullscreen;
document.ondblclick = (e) => {
  if (!e.target.closest("header,main,footer")) fullscreen();
};
document.onkeydown = (e) => {
  if (e.key === "Escape" || e.key === "Tab") {
    document.body.classList.remove("quiet");
    if (e.key === "Escape") menu(false);
  }
  if (e.code === "Space" && e.target === document.body) {
    e.preventDefault();
    play.click();
  }
};

let idleTimer;
function wake() {
  document.body.classList.remove("idle");
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => document.body.classList.add("idle"), 5000);
}
for (const event of [
  "pointermove",
  "pointerdown",
  "pointerup",
  "keydown",
  "wheel",
  "focusin",
  "visibilitychange",
])
  document.addEventListener(event, wake, { passive: true });
wake();
const world = $("#land").getContext("webgl2") ? createWorld($("#land")) : null;
function show(delta) {
  scene = (scene + delta + 3) % 3;
  $("h1").textContent = ["Forest lake", "Cape dusk", "City lights"][scene];
  $("#number").textContent = "0" + (scene + 1) + " / 03";
  if (world) world.select(scene);
  else landscape($("#land"), scene);
}
$("#prev").onclick = () => show(-1);
$("#next").onclick = () => show(1);
window.onresize = () => show(0);
show(0);
function updateMotion() {
  motion.setAttribute("aria-pressed", moving);
  world?.motion(moving);
}
motion.onclick = () => {
  moving = !moving;
  updateMotion();
};
updateMotion();
