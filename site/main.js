// Promptu landing page: the live prompter demo and the "what they see" toggles.
// Motion here explains the product; nothing animates just to decorate.
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- the demo prompter ----------
const demo = $("#demo");
const track = $("#track");
const fill = $("#pfill");
const playBtn = $("#demo-play");
const speed = $("#demo-speed");
const speedOut = $("#demo-speed-out");

const words = track.textContent
  .replace(/\[[^\]]*\]|\([^)]*\)/g, "")
  .split(/\s+/)
  .filter((w) => /\w/.test(w)).length;
let wpm = Number(speed.value);
let offset = 0;
let playing = !reduceMotion;
let last = 0;
let holdUntil = 0;
let demoOnScreen = true;
let rafId = 0;

const maxOffset = () => Math.max(1, track.offsetHeight - track.parentElement.clientHeight * 0.45);

function frame(now) {
  rafId = 0;
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (now > holdUntil) {
    // Same idea as the app: the whole script takes words / wpm minutes.
    offset += (maxOffset() / ((words / wpm) * 60)) * dt;
    if (offset >= maxOffset()) {
      offset = 0;
      holdUntil = now + 1400; // rest at the top before going round again
    }
    track.style.transform = `translateY(${-offset}px)`;
    fill.style.transform = `scaleX(${offset / maxOffset()})`;
  }
  tick();
}

// The loop runs only while it has something to do: playing, on screen, tab visible.
function tick() {
  if (rafId || !playing || !demoOnScreen || document.hidden) return;
  rafId = requestAnimationFrame((t) => {
    if (!last || t - last > 200) last = t; // no jump after a pause
    frame(t);
  });
}
document.addEventListener("visibilitychange", tick);

function setPlaying(next) {
  playing = next;
  playBtn.setAttribute("aria-pressed", String(playing));
  $("span", playBtn).textContent = playing ? "Pause" : "Play";
  track.style.willChange = playing ? "transform" : "";
  tick();
}
setPlaying(playing);
playBtn.addEventListener("click", () => setPlaying(!playing));
$("#prompter").addEventListener("click", () => setPlaying(!playing));

function showSpeed() {
  speedOut.textContent = `${wpm} wpm`;
  speed.setAttribute("aria-valuetext", `${wpm} words per minute`);
}
speed.addEventListener("input", () => {
  wpm = Number(speed.value);
  showSpeed();
});
showSpeed();

// ---------- your screen / what they see ----------
function toggle(buttons, attr, onPick) {
  const pick = (value) => {
    for (const b of buttons) b.setAttribute("aria-pressed", String(b.dataset[attr] === value));
    onPick(value);
  };
  for (const b of buttons) b.addEventListener("click", () => pick(b.dataset[attr]));
  return pick;
}

const setView = toggle($$(".demo .seg button"), "view", (v) => (demo.dataset.view = v));
const bandStage = $("#band-stage");
toggle($$("#band-seg button"), "band", (v) => (bandStage.dataset.band = v));

// A link to #what-they-see opens the demo the way the call sees it.
if (location.hash === "#what-they-see") {
  setView("them");
  requestAnimationFrame(() => demo.scrollIntoView({ block: "center" }));
}

// ---------- the call clock, only while the demo is on screen ----------
const clock = $("#call-time");
let secs = 12 * 60 + 4;
let clockTimer = 0;
const tickClock = () => {
  secs += 1;
  clock.textContent = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;
};

if ("IntersectionObserver" in window) {
  new IntersectionObserver(([e]) => {
    demoOnScreen = e.isIntersecting;
    clearInterval(clockTimer);
    if (demoOnScreen) clockTimer = setInterval(tickClock, 1000);
    tick();
  }).observe(demo);
} else {
  clockTimer = setInterval(tickClock, 1000);
}

// ---------- download for this OS ----------
const ua = navigator.userAgent;
const os = /iPhone|iPad|Android/i.test(ua)
  ? null
  : /Mac/i.test(ua)
    ? "mac"
    : /Win/i.test(ua)
      ? "win"
      : /Linux|X11/i.test(ua)
        ? "linux"
        : null;
const osName = { mac: "macOS", win: "Windows", linux: "Linux" };
if (os) {
  $("#os-name").textContent = osName[os];
  $(`.dl[data-os="${os}"]`)?.classList.add("recommended");
}
