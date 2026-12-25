// Promptu landing page: the live prompter demo, the "what they see" toggle, and small touches.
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

const words = track.textContent.replace(/\[[^\]]*\]|\([^)]*\)/g, "").split(/\s+/).filter((w) => /\w/.test(w)).length;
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
    const pxPerSec = maxOffset() / ((words / wpm) * 60);
    offset += pxPerSec * dt;
    if (offset >= maxOffset()) {
      offset = 0;
      holdUntil = now + 1400; // pause at the top before going round again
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
const viewButtons = $$(".seg button");
function setView(view) {
  demo.dataset.view = view;
  for (const b of viewButtons) b.setAttribute("aria-checked", String(b.dataset.view === view));
}
for (const b of viewButtons) b.addEventListener("click", () => setView(b.dataset.view));
// A link to #what-they-see opens the demo the way the call sees it.
if (location.hash === "#what-they-see") {
  setView("them");
  requestAnimationFrame(() => demo.scrollIntoView({ block: "center" }));
}
for (const link of $$("[data-jump]")) {
  link.addEventListener("click", () => {
    setView(link.dataset.jump);
    demo.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
  });
}

// A ticking call clock, for life.
const clock = $("#call-time");
let secs = 12 * 60 + 4;
setInterval(() => {
  secs += 1;
  clock.textContent = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;
}, 1000);

// ---------- download for this OS ----------
const ua = navigator.userAgent;
const os = /Mac/i.test(ua) && !/iPhone|iPad/i.test(ua) ? "mac" : /Win/i.test(ua) ? "win" : /Linux|X11/i.test(ua) && !/Android/i.test(ua) ? "linux" : null;
const osName = { mac: "macOS", win: "Windows", linux: "Linux" };
if (os) {
  $("#hero-download-label").textContent = `Download for ${osName[os]}`;
  $(`.dl[data-os="${os}"]`)?.classList.add("recommended");
}

// ---------- nav border once scrolled ----------
const nav = $(".nav");
const onScroll = () => nav.classList.toggle("scrolled", window.scrollY > 8);
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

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
    { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
  );
  $$(".reveal").forEach((el, i) => {
    // Stagger siblings a little.
    el.style.transitionDelay = `${Math.min(i % 4, 3) * 60}ms`;
    io.observe(el);
  });
} else {
  $$(".reveal").forEach((el) => el.classList.add("in"));
}

// ---------- card light follows the pointer ----------
for (const card of $$(".card")) {
  card.addEventListener("pointermove", (e) => {
    const r = card.getBoundingClientRect();
    card.style.setProperty("--mx", `${((e.clientX - r.left) / r.width) * 100}%`);
  });
}
