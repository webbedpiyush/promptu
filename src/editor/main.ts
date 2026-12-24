import { invoke } from "@tauri-apps/api/core";
import { emit, listen } from "@tauri-apps/api/event";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { EV, type Command, type PrompterState, type ScriptPayload } from "../shared/events";
import { countWords, formatDuration, WELCOME_SCRIPT } from "../shared/script";
import { MOD_LABEL, SHORTCUTS } from "../shared/shortcuts";
import { LIMITS, normalizeSettings, type Placement, type Settings } from "../shared/settings";

interface ScriptMeta {
  id: string;
  title: string;
  modified: number;
}

interface ScreenInfo {
  topInset: number;
  notchWidth: number;
  captureHidingSupported: boolean;
}

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const listEl = $<HTMLUListElement>("list");
const titleEl = $<HTMLInputElement>("title");
const bodyEl = $<HTMLTextAreaElement>("body");
const statsEl = $<HTMLSpanElement>("stats");
const savedEl = $<HTMLSpanElement>("saved");
const deleteBtn = $<HTMLButtonElement>("delete");
const showBtn = $<HTMLButtonElement>("show");
const playBtn = $<HTMLButtonElement>("play");
const progressEl = $<HTMLDivElement>("progress");
const captureNote = $<HTMLParagraphElement>("capture-note");

let settings: Settings = normalizeSettings(await invoke("load_settings"));
let scripts: ScriptMeta[] = [];
let currentId: string | null = null;
let prompterVisible = true;

// ---------- helpers ----------

function debounce<A extends unknown[]>(fn: (...args: A) => void, ms: number) {
  let t: number | undefined;
  return (...args: A) => {
    window.clearTimeout(t);
    t = window.setTimeout(() => fn(...args), ms);
  };
}

function report(err: unknown) {
  console.error(err);
  savedEl.textContent = `Error: ${String(err)}`;
}

// ---------- prompter link ----------

function sendScript() {
  const payload: ScriptPayload = { id: currentId, title: titleEl.value, text: bodyEl.value };
  void emit(EV.script, payload);
}
const sendScriptSoon = debounce(sendScript, 200);

function sendSettings() {
  void emit(EV.settings, settings);
}

function command(cmd: Command) {
  void emit(EV.command, cmd);
}

await listen(EV.ready, () => {
  sendSettings();
  sendScript();
});

await listen<boolean>(EV.visibility, (e) => {
  prompterVisible = e.payload;
  showBtn.textContent = prompterVisible ? "Hide prompter" : "Show prompter";
});

await listen<PrompterState>(EV.state, (e) => {
  const s = e.payload;
  playBtn.textContent = s.countingDown ? "Starting…" : s.playing ? "Pause" : s.finished ? "Play again" : "Play";
  progressEl.style.width = `${Math.round(s.progress * 100)}%`;
  if (s.speedWpm !== settings.speedWpm) {
    // Speed changed with a shortcut on the prompter: reflect and remember it.
    settings.speedWpm = s.speedWpm;
    syncControls();
    updateStats();
    saveSettingsSoon();
  }
});

// ---------- scripts ----------

function renderList() {
  listEl.innerHTML = "";
  for (const s of scripts) {
    const li = document.createElement("li");
    li.textContent = s.title;
    li.title = s.title;
    li.classList.toggle("active", s.id === currentId);
    li.addEventListener("click", () => void openScript(s.id));
    listEl.append(li);
  }
}

async function refreshList() {
  scripts = await invoke<ScriptMeta[]>("list_scripts");
  renderList();
}

function updateStats() {
  const words = countWords(bodyEl.value);
  statsEl.textContent = `${words} words · about ${formatDuration(words, settings.speedWpm)} at ${settings.speedWpm} wpm`;
}

async function openScript(id: string) {
  await flushSave();
  const meta = scripts.find((s) => s.id === id);
  bodyEl.value = await invoke<string>("read_script", { id });
  titleEl.value = meta?.title ?? id.replace(/\.md$/, "");
  currentId = id;
  savedEl.textContent = "";
  renderList();
  updateStats();
  sendScript();
}

let dirty = false;
async function save() {
  if (!dirty) return;
  dirty = false;
  try {
    const meta = await invoke<ScriptMeta>("save_script", {
      id: currentId,
      title: titleEl.value.trim() || "Untitled",
      body: bodyEl.value,
    });
    const renamed = meta.id !== currentId;
    currentId = meta.id;
    savedEl.textContent = "Saved";
    if (renamed) await refreshList();
  } catch (err) {
    report(err);
  }
}
const saveSoon = debounce(() => void save(), 500);
async function flushSave() {
  await save();
}

async function newScript() {
  await flushSave();
  const meta = await invoke<ScriptMeta>("save_script", { id: null, title: "Untitled", body: "" });
  await refreshList();
  await openScript(meta.id);
  titleEl.select();
  titleEl.focus();
}

let deleteArmed = false;
let disarmTimer: number | undefined;
async function deleteCurrent() {
  if (!currentId) return;
  if (!deleteArmed) {
    // Two clicks to delete; the file goes to the .trash folder, not gone for good.
    deleteArmed = true;
    deleteBtn.classList.add("armed");
    deleteBtn.textContent = "Click again to delete";
    disarmTimer = window.setTimeout(disarmDelete, 3000);
    return;
  }
  disarmDelete();
  dirty = false;
  await invoke("delete_script", { id: currentId });
  currentId = null;
  await refreshList();
  if (scripts.length) await openScript(scripts[0].id);
  else await newScript();
}
function disarmDelete() {
  window.clearTimeout(disarmTimer);
  deleteArmed = false;
  deleteBtn.classList.remove("armed");
  deleteBtn.textContent = "Delete";
}

titleEl.addEventListener("input", () => {
  dirty = true;
  savedEl.textContent = "";
  saveSoon();
  sendScriptSoon();
});
bodyEl.addEventListener("input", () => {
  dirty = true;
  savedEl.textContent = "";
  updateStats();
  saveSoon();
  sendScriptSoon();
});
$("new").addEventListener("click", () => void newScript().catch(report));
$("open-folder").addEventListener("click", () => void invoke("open_scripts_folder").catch(report));
deleteBtn.addEventListener("click", () => void deleteCurrent().catch(report));
window.addEventListener("blur", () => void flushSave());
// Save the last keystrokes before the window closes (and the app quits).
await getCurrentWindow().onCloseRequested(async () => {
  await flushSave();
});

// ---------- settings controls ----------

type RangeKey = keyof typeof LIMITS;
const RANGE_KEYS = Object.keys(LIMITS) as RangeKey[];

function formatValue(key: RangeKey, v: number): string {
  switch (key) {
    case "speedWpm":
      return `${v} wpm`;
    case "fontSize":
    case "width":
    case "height":
      return `${v}px`;
    case "opacity":
      return `${Math.round(v * 100)}%`;
    case "countdown":
      return v ? `${v}s` : "off";
  }
}

function syncControls() {
  for (const key of RANGE_KEYS) {
    const input = $<HTMLInputElement>(key);
    input.value = String(settings[key]);
    $<HTMLOutputElement>(`${key}-out`).textContent = formatValue(key, settings[key]);
  }
  for (const key of ["hideFromCapture", "clickThrough", "mirror"] as const) {
    $<HTMLInputElement>(key).checked = settings[key];
  }
  for (const btn of document.querySelectorAll<HTMLButtonElement>("[data-placement]")) {
    btn.setAttribute("aria-checked", String(btn.dataset.placement === settings.placement));
  }
}

const saveSettingsSoon = debounce(() => void invoke("save_settings", { settings }).catch(report), 400);

function changeSettings(patch: Partial<Settings>) {
  settings = normalizeSettings({ ...settings, ...patch });
  syncControls();
  updateStats();
  sendSettings();
  saveSettingsSoon();
}

for (const key of RANGE_KEYS) {
  const input = $<HTMLInputElement>(key);
  const lim = LIMITS[key];
  input.min = String(lim.min);
  input.max = String(lim.max);
  input.step = String(lim.step);
  input.addEventListener("input", () => changeSettings({ [key]: Number(input.value) }));
}

$<HTMLInputElement>("mirror").addEventListener("change", (e) =>
  changeSettings({ mirror: (e.target as HTMLInputElement).checked }),
);
$<HTMLInputElement>("hideFromCapture").addEventListener("change", (e) => {
  const hidden = (e.target as HTMLInputElement).checked;
  changeSettings({ hideFromCapture: hidden });
  void invoke("set_capture_hidden", { hidden }).catch(report);
});
$<HTMLInputElement>("clickThrough").addEventListener("change", (e) => {
  const enabled = (e.target as HTMLInputElement).checked;
  changeSettings({ clickThrough: enabled });
  void invoke("set_click_through", { enabled }).catch(report);
});
for (const btn of document.querySelectorAll<HTMLButtonElement>("[data-placement]")) {
  btn.addEventListener("click", () => changeSettings({ placement: btn.dataset.placement as Placement }));
}

// ---------- transport ----------

async function setPrompterVisible(visible: boolean) {
  prompterVisible = visible;
  showBtn.textContent = visible ? "Hide prompter" : "Show prompter";
  await invoke("set_prompter_visible", { visible });
}

showBtn.addEventListener("click", () => void setPrompterVisible(!prompterVisible).catch(report));
playBtn.addEventListener("click", () => command("toggle"));
$("restart").addEventListener("click", () => command("restart"));

// ---------- start ----------

function renderShortcuts() {
  const dl = $<HTMLDListElement>("keys");
  dl.innerHTML = "";
  for (const s of SHORTCUTS) {
    const dt = document.createElement("dt");
    dt.textContent = `${MOD_LABEL}${s.key}`;
    const dd = document.createElement("dd");
    dd.textContent = s.action;
    dl.append(dt, dd);
  }
}

async function init() {
  syncControls();
  renderShortcuts();

  const info = await invoke<ScreenInfo>("screen_info");
  if (!info.captureHidingSupported) {
    captureNote.hidden = false;
    captureNote.textContent =
      "Linux can't hide a window from screen sharing yet. Share a single window instead of your whole screen, or keep the prompter on a screen you don't share. On Hyprland, add a no_screen_share window rule for Promptu.";
  }
  await invoke("set_capture_hidden", { hidden: settings.hideFromCapture });
  await invoke("set_click_through", { enabled: settings.clickThrough });

  await refreshList();
  if (!scripts.length) {
    await invoke("save_script", { id: null, title: "Welcome to Promptu", body: WELCOME_SCRIPT });
    await refreshList();
  }
  await openScript(scripts[0].id);
  sendSettings();
  await setPrompterVisible(true);
}

init().catch(report);
