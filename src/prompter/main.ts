import { emit, listen } from "@tauri-apps/api/event";
import { invoke } from "@tauri-apps/api/core";
import { EV, type Command, type PrompterState, type ScriptPayload } from "../shared/events";
import { countWords, parseScript, WELCOME_SCRIPT } from "../shared/script";
import { DEFAULT_SETTINGS, LIMITS, clamp, normalizeSettings, type Settings } from "../shared/settings";

interface ScreenInfo {
  topInset: number;
  notchWidth: number;
  captureHidingSupported: boolean;
}

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const panel = $<HTMLDivElement>("panel");
const viewport = $<HTMLDivElement>("viewport");
const track = $<HTMLDivElement>("track");
const countdownEl = $<HTMLDivElement>("countdown");
const badge = $<HTMLDivElement>("badge");
const barFill = $<HTMLDivElement>("bar-fill");

let settings: Settings = { ...DEFAULT_SETTINGS };
let words = 0;
let offset = 0;
let playing = false;
let countingDown = false;
let finished = false;
let lastFrame = 0;
let countdownTimer: number | undefined;
let lastLayoutKey = "";
/** False until the editor sends the saved settings: until then our speed is only the default,
 *  and reporting it would overwrite the user's saved speed in the editor. */
let settingsReceived = false;

// ---------- rendering ----------

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

let currentScriptId: string | null | undefined;

function renderScript(text: string, id: string | null) {
  // Editing the script that is on screen keeps the reading position (and playback).
  const sameScript = id !== null && id === currentScriptId;
  currentScriptId = id;
  const blocks = parseScript(text);
  words = countWords(text);
  track.innerHTML =
    blocks
      .map((b) =>
        b.kind === "heading"
          ? `<h2>${escapeHtml(b.text)}</h2>`
          : `<p>${b.parts.map((p) => (p.cue ? `<span class="cue">${escapeHtml(p.text)}</span>` : escapeHtml(p.text))).join("")}</p>`,
      )
      .join("") + `<div class="end">— end —</div>`;
  if (sameScript) {
    setOffset(offset);
    return;
  }
  stop();
  finished = false;
  setOffset(0);
  sendState();
}

function lineHeight(): number {
  return settings.fontSize * 1.42;
}

/** How far the track can scroll: until the last lines reach the top of the viewport. */
function maxOffset(): number {
  return Math.max(0, track.offsetHeight - lineHeight() * 2);
}

/** Pixels per second for the chosen words-per-minute. */
function pxPerSecond(): number {
  const seconds = (Math.max(words, 1) / settings.speedWpm) * 60;
  return maxOffset() / seconds;
}

function setOffset(px: number) {
  offset = clamp(px, 0, maxOffset());
  track.style.transform = `translateY(${-offset}px)`;
  const max = maxOffset();
  barFill.style.width = `${max ? (offset / max) * 100 : 0}%`;
}

// ---------- playback ----------

function sendState() {
  if (!settingsReceived) return;
  const state: PrompterState = {
    playing,
    countingDown,
    progress: maxOffset() ? offset / maxOffset() : 0,
    speedWpm: settings.speedWpm,
    finished,
  };
  void emit(EV.state, state);
}

let lastStateSent = 0;

function frame(now: number) {
  if (!playing) return;
  const dt = Math.min(0.1, (now - lastFrame) / 1000);
  lastFrame = now;
  setOffset(offset + pxPerSecond() * dt);
  // Keep the editor's progress bar moving, without flooding it with events.
  if (now - lastStateSent > 500) {
    lastStateSent = now;
    sendState();
  }
  if (offset >= maxOffset()) {
    finished = true;
    stop();
    flash("End");
    sendState();
    return;
  }
  requestAnimationFrame(frame);
}

function beginScrolling() {
  playing = true;
  lastFrame = performance.now();
  requestAnimationFrame(frame);
  sendState();
}

function start() {
  if (playing || countingDown) return;
  if (finished || offset >= maxOffset()) {
    setOffset(0);
    finished = false;
  }
  if (offset === 0 && settings.countdown > 0) runCountdown(settings.countdown);
  else beginScrolling();
}

function runCountdown(n: number) {
  countingDown = true;
  countdownEl.hidden = false;
  countdownEl.textContent = String(n);
  sendState();
  countdownTimer = window.setInterval(() => {
    n -= 1;
    if (n > 0) {
      countdownEl.textContent = String(n);
      return;
    }
    window.clearInterval(countdownTimer);
    countdownEl.hidden = true;
    countingDown = false;
    beginScrolling();
  }, 1000);
}

function stop() {
  window.clearInterval(countdownTimer);
  countdownEl.hidden = true;
  const changed = playing || countingDown;
  playing = false;
  countingDown = false;
  if (changed) sendState();
}

let badgeTimer: number | undefined;
function flash(text: string) {
  badge.textContent = text;
  badge.classList.add("show");
  window.clearTimeout(badgeTimer);
  badgeTimer = window.setTimeout(() => badge.classList.remove("show"), 1200);
}

function changeSpeed(delta: number) {
  const { min, max } = LIMITS.speedWpm;
  settings.speedWpm = clamp(settings.speedWpm + delta, min, max);
  flash(`${settings.speedWpm} wpm`);
  sendState();
}

function nudge(lines: number) {
  setOffset(offset + lineHeight() * lines);
  finished = false;
  sendState();
}

function run(cmd: Command) {
  switch (cmd) {
    case "toggle":
      if (playing || countingDown) {
        stop();
        flash("Paused");
      } else start();
      break;
    case "play":
      start();
      break;
    case "pause":
      stop();
      break;
    case "restart":
      stop();
      finished = false;
      setOffset(0);
      flash("Top");
      sendState();
      break;
    case "faster":
      changeSpeed(LIMITS.speedWpm.step);
      break;
    case "slower":
      changeSpeed(-LIMITS.speedWpm.step);
      break;
    case "back":
      nudge(-2);
      break;
    case "forward":
      nudge(2);
      break;
  }
}

// ---------- settings ----------

async function applySettings(next: Settings) {
  settings = next;
  const root = document.documentElement.style;
  root.setProperty("--bg-opacity", String(settings.opacity));
  root.setProperty("--font-size", `${settings.fontSize}px`);
  panel.classList.toggle("camera", settings.placement === "camera");
  panel.classList.toggle("free", settings.placement === "free");
  panel.classList.toggle("mirror", settings.mirror);

  // Only move/resize the window when the layout really changed, so a panel
  // the user dragged somewhere isn't pulled back on every settings change.
  const key = `${settings.width}x${settings.height}:${settings.placement}`;
  if (key !== lastLayoutKey) {
    lastLayoutKey = key;
    try {
      const info = await invoke<ScreenInfo>("layout_prompter", {
        layout: { width: settings.width, height: settings.height, placement: settings.placement },
      });
      const inset = settings.placement === "camera" ? info.topInset : 0;
      root.setProperty("--top-inset", `${inset}px`);
    } catch (err) {
      console.error("layout_prompter failed", err);
    }
  }
  setOffset(offset);
}

// ---------- input ----------

viewport.addEventListener("click", () => run("toggle"));
viewport.addEventListener(
  "wheel",
  (e) => {
    e.preventDefault();
    setOffset(offset + e.deltaY);
    finished = false;
  },
  { passive: false },
);
window.addEventListener("keydown", (e) => {
  const keys: Record<string, Command> = {
    " ": "toggle",
    ArrowUp: "faster",
    ArrowDown: "slower",
    ArrowLeft: "back",
    ArrowRight: "forward",
    Home: "restart",
  };
  const cmd = keys[e.key];
  if (cmd) {
    e.preventDefault();
    run(cmd);
  }
});

// ---------- wiring ----------

await listen<ScriptPayload>(EV.script, (e) => renderScript(e.payload.text, e.payload.id));
await listen<Settings>(EV.settings, (e) => {
  const first = !settingsReceived;
  settingsReceived = true;
  void applySettings(normalizeSettings(e.payload));
  if (first) sendState();
});
await listen<Command>(EV.command, (e) => run(e.payload));

renderScript(WELCOME_SCRIPT, null);
await applySettings(settings);
await emit(EV.ready);
