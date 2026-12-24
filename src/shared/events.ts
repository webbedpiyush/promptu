import type { Settings } from "./settings";

/** Event names shared by the editor, the prompter and the Rust side (shortcuts). */
export const EV = {
  /** editor → prompter: the script to show. */
  script: "promptu:script",
  /** editor → prompter: settings changed. */
  settings: "promptu:settings",
  /** anyone → prompter: a playback command. */
  command: "promptu:command",
  /** prompter → editor: playback state, sent on every change. */
  state: "promptu:state",
  /** prompter → editor: the prompter page loaded and wants script + settings. */
  ready: "promptu:ready",
  /** Rust → editor: the prompter was shown or hidden with a shortcut. */
  visibility: "promptu:visibility",
} as const;

export type Command =
  | "toggle"
  | "play"
  | "pause"
  | "restart"
  | "faster"
  | "slower"
  | "back"
  | "forward";

export interface ScriptPayload {
  /** The script's file name; the prompter keeps its place while the same script is edited. */
  id: string | null;
  title: string;
  text: string;
}

export interface PrompterState {
  playing: boolean;
  countingDown: boolean;
  /** 0–1, how far through the script. */
  progress: number;
  speedWpm: number;
  finished: boolean;
}

export type SettingsPayload = Settings;
