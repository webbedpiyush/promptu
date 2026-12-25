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
let demoOnScreen = true;
let rafId = 0;

const maxOffset = () => Math.max(1, track.offsetHeight - track.parentElement.clientHeight * 0.45);

function setFill(input) {
  const pct = ((input.value - input.min) / (input.max - input.min)) * 100;
  input.style.setProperty("--fill", `${pct}%`);
}

function frame(now) {
  rafId = 0;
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
    fill.style.transform = `scaleX(${offset / maxOffset()})`;
  }
  tick();
}

// The loop runs only while it has something to do: playing, on screen, tab visible.
function tick() {
  if (rafId || !playing || !demoOnScreen || document.hidden) return;
  rafId = requestAnimationFrame((t) => {
    if (!last || t - last > 200) last = t; // don't jump after a pause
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

speed.addEventListener("input", () => {
  wpm = Number(speed.value);
  speedOut.textContent = `${wpm} wpm`;
  speed.setAttribute("aria-valuetext", `${wpm} words per minute`);
  setFill(speed);
});
speed.setAttribute("aria-valuetext", `${wpm} words per minute`);
setFill(speed);

// ---------- your screen / what they see ----------
function toggleGroup(buttons, attr, onPick) {
  for (const b of buttons) b.addEventListener("click", () => onPick(b.dataset[attr]));
}
const press = (buttons, attr, value) => {
  for (const b of buttons) b.setAttribute("aria-pressed", String(b.dataset[attr] === value));
};
const viewButtons = $$(".demo .seg button");
function setView(view) {
  demo.dataset.view = view;
  press(viewButtons, "view", view);
}
toggleGroup(viewButtons, "view", setView);

// A link to #what-they-see opens the demo the way the call sees it.
if (location.hash === "#what-they-see") {
  setView("them");
  requestAnimationFrame(() => demo.scrollIntoView({ block: "center" }));
}

// The dark band: flips on its own until someone picks a side.
const bandStage = $("#band-stage");
const bandButtons = $$("#band-seg button");
let bandTouched = false;
let bandTimer = 0;
function setBand(v) {
  bandStage.dataset.band = v;
  press(bandButtons, "band", v);
}
toggleGroup(bandButtons, "band", (v) => {
  bandTouched = true;
  setBand(v);
});
// Someone reaching for the toggle by keyboard gets it to themselves.
$("#band-seg").addEventListener("focusin", () => (bandTouched = true));

// A ticking call clock.
const clock = $("#call-time");
let secs = 12 * 60 + 4;
let clockTimer = 0;
const tickClock = () => {
  secs += 1;
  clock.textContent = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;
};

// ---------- only animate what's on screen ----------
const floatersEl = $(".floaters");
if ("IntersectionObserver" in window) {
  const watch = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.target === demo) {
        demoOnScreen = e.isIntersecting;
        clearInterval(clockTimer);
        if (demoOnScreen) clockTimer = setInterval(tickClock, 1000);
        tick();
      } else if (e.target === bandStage) {
        clearInterval(bandTimer);
        if (e.isIntersecting && !reduceMotion) {
          bandTimer = setInterval(() => {
            if (!bandTouched) setBand(bandStage.dataset.band === "you" ? "them" : "you");
          }, 2600);
        }
      } else if (e.target === floatersEl) {
        floatersEl.classList.toggle("paused", !e.isIntersecting);
      }
    }
  });
  [demo, bandStage, floatersEl].forEach((el) => el && watch.observe(el));
} else {
  clockTimer = setInterval(tickClock, 1000);
  tick();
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

// ---------- nav background once scrolled ----------
const nav = $("#nav");
const onScroll = () => nav.classList.toggle("scrolled", window.scrollY > 10);
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

// ---------- floaters drift a little with the pointer ----------
// Eased toward the pointer, not pinned to it, and the loop stops once they settle.
if (!reduceMotion && window.matchMedia("(pointer: fine)").matches) {
  const floaters = $$(".fl").map((el, i) => ({ el, depth: ((i % 4) + 1) * 4, x: 0, y: 0 }));
  let tx = 0;
  let ty = 0;
  let driftId = 0;
  const drift = () => {
    driftId = 0;
    let moving = false;
    for (const f of floaters) {
      const gx = tx * f.depth;
      const gy = ty * f.depth;
      f.x += (gx - f.x) * 0.08;
      f.y += (gy - f.y) * 0.08;
      if (Math.abs(gx - f.x) > 0.05 || Math.abs(gy - f.y) > 0.05) moving = true;
      f.el.style.translate = `${f.x.toFixed(2)}px ${f.y.toFixed(2)}px`;
    }
    if (moving && !floatersEl.classList.contains("paused")) driftId = requestAnimationFrame(drift);
  };
  window.addEventListener(
    "pointermove",
    (e) => {
      tx = e.clientX / window.innerWidth - 0.5;
      ty = e.clientY / window.innerHeight - 0.5;
      if (!driftId) driftId = requestAnimationFrame(drift);
    },
    { passive: true },
  );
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
  // Stagger siblings that arrive together, not the whole page in a repeating pattern.
  $$(".reveal").forEach((el) => {
    const sibs = [...el.parentElement.children].filter((c) => c.classList.contains("reveal"));
    el.style.transitionDelay = `${Math.min(sibs.indexOf(el), 4) * 60}ms`;
    io.observe(el);
  });
} else {
  $$(".reveal").forEach((el) => el.classList.add("in"));
}
