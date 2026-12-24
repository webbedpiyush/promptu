import { invoke } from "@tauri-apps/api/core";

// Temporary: show the prompter so the scrolling can be tried before the editor exists.
await invoke("set_prompter_visible", { visible: true });
