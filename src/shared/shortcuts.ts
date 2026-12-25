/** Labels for the global shortcuts registered in src-tauri/src/shortcuts.rs. */

export const IS_MAC = navigator.userAgent.includes("Mac");

/** The modifier keys, one label per key. */
export const MOD_KEYS = IS_MAC ? ["⌃", "⌥"] : ["Ctrl", "Alt"];

export const SHORTCUTS: { key: string; action: string }[] = [
  { key: "Space", action: "Play / pause" },
  { key: "↑ / ↓", action: "Faster / slower" },
  { key: "← / →", action: "Back / forward" },
  { key: "R", action: "Back to the top" },
  { key: "H", action: "Show / hide prompter" },
];
