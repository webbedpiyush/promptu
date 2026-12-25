// Promptu landing page: the live prompter demo, the "what they see" toggles, and small touches.
document.documentElement.classList.add("js");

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
let last = performance.now();
let holdUntil = 0;

const maxOffset = () => Math.max(1, track.offsetHeight - track.parentElement.clientHeight * 0.45);

function setFill(input) {
  const pct = ((input.value - input.min) / (input.max - input.min)) * 100;
  input.style.setProperty("--fill", `${pct}%`);
}

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (playing && now > holdUntil) {
    // Same idea as the app: the whole script takes words / wpm minutes.
    offset += (maxOffset() / ((words / wpm) * 60)) * dt;
    if (offset >= maxOffset()) {
      offset = 0;
      holdUntil = now + 1400; // rest at the top before going round again
    }
    track.style.transform = `translateY(${-offset}px)`;
    fill.style.width = `${(offset / maxOffset()) * 100}%`;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

function setPlaying(next) {
  playing = next;
  playBtn.setAttribute("aria-pressed", String(playing));
  $("span", playBtn).textContent = playing ? "Pause" : "Play";
}
setPlaying(playing);
playBtn.addEventListener("click", () => setPlaying(!playing));
$("#prompter").addEventListener("click", () => setPlaying(!playing));

speed.addEventListener("input", () => {
  wpm = Number(speed.value);
  speedOut.textContent = `${wpm} wpm`;
  setFill(speed);
});
setFill(speed);

// ---------- your screen / what they see ----------
function radioGroup(buttons, attr, onPick) {
  for (const b of buttons) {
    b.addEventListener("click", () => {
      for (const o of buttons) o.setAttribute("aria-checked", String(o === b));
      onPick(b.dataset[attr]);
    });
  }
}
const viewButtons = $$(".demo .seg button");
function setView(view) {
  demo.dataset.view = view;
  for (const b of viewButtons) b.setAttribute("aria-checked", String(b.dataset.view === view));
}
radioGroup(viewButtons, "view", setView);

// A link to #what-they-see opens the demo the way the call sees it.
if (location.hash === "#what-they-see") {
  setView("them");
  requestAnimationFrame(() => demo.scrollIntoView({ block: "center" }));
}

// The dark band: flips on its own until someone picks a side.
const bandStage = $("#band-stage");
const bandButtons = $$("#band-seg button");
let bandTouched = false;
function setBand(v) {
  bandStage.dataset.band = v;
  for (const b of bandButtons) b.setAttribute("aria-checked", String(b.dataset.band === v));
}
radioGroup(bandButtons, "band", (v) => {
  bandTouched = true;
  setBand(v);
});
if (!reduceMotion) {
  setInterval(() => {
    if (!bandTouched) setBand(bandStage.dataset.band === "you" ? "them" : "you");
  }, 2600);
}

// A ticking call clock.
const clock = $("#call-time");
let secs = 12 * 60 + 4;
setInterval(() => {
  secs += 1;
  clock.textContent = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;
}, 1000);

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

// ---------- nav background once scrolled ----------
const nav = $("#nav");
const onScroll = () => nav.classList.toggle("scrolled", window.scrollY > 10);
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

// ---------- floaters drift a little with the pointer ----------
if (!reduceMotion && window.matchMedia("(pointer: fine)").matches) {
  const floaters = $$(".fl");
  window.addEventListener("pointermove", (e) => {
    const x = e.clientX / window.innerWidth - 0.5;
    const y = e.clientY / window.innerHeight - 0.5;
    floaters.forEach((el, i) => {
      const depth = ((i % 4) + 1) * 4;
      el.style.setProperty("--px", `${x * depth}px`);
      el.style.setProperty("--py", `${y * depth}px`);
    });
  });
}

// ---------- reveal on scroll ----------
if ("IntersectionObserver" in window && !reduceMotion) {
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          e.target.classList.add("in");
          io.unobserve(e.target);
        }
      }
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.06 },
  );
  $$(".reveal").forEach((el, i) => {
    el.style.transitionDelay = `${(i % 3) * 70}ms`;
    io.observe(el);
  });
} else {
  $$(".reveal").forEach((el) => el.classList.add("in"));
}
