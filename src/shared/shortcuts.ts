/** Labels for the global shortcuts registered in src-tauri/src/shortcuts.rs. */

const isMac = navigator.userAgent.includes("Mac");

export const MOD_LABEL = isMac ? "⌃⌥" : "Ctrl+Alt+";

export const SHORTCUTS: { key: string; action: string }[] = [
  { key: "Space", action: "Play / pause" },
  { key: "↑ / ↓", action: "Faster / slower" },
  { key: "← / →", action: "Back / forward" },
  { key: "R", action: "Back to the top" },
  { key: "H", action: "Show / hide prompter" },
];
