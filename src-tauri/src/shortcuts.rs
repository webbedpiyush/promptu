//! Global shortcuts, so the prompter can be driven while a call or a
//! recording app is in front. All use Control+Alt (⌃⌥ on a Mac), like
//! the shortcuts in Cue, so they don't clash with text editing keys.

use tauri::{App, AppHandle, Emitter, Manager};
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Modifiers, Shortcut, ShortcutState};

use crate::prompter;

/// Must match EV.command / EV.visibility in src/shared/events.ts.
pub const COMMAND_EVENT: &str = "promptu:command";
const VISIBILITY_EVENT: &str = "promptu:visibility";

enum Action {
    Command(&'static str),
    ToggleVisible,
}

const BINDINGS: [(Code, Action); 7] = [
    (Code::Space, Action::Command("toggle")),
    (Code::ArrowUp, Action::Command("faster")),
    (Code::ArrowDown, Action::Command("slower")),
    (Code::ArrowLeft, Action::Command("back")),
    (Code::ArrowRight, Action::Command("forward")),
    (Code::KeyR, Action::Command("restart")),
    (Code::KeyH, Action::ToggleVisible),
];

fn shortcut(code: Code) -> Shortcut {
    Shortcut::new(Some(Modifiers::CONTROL | Modifiers::ALT), code)
}

pub fn toggle_prompter(app: &AppHandle) {
    let Some(window) = app.get_webview_window(prompter::LABEL) else { return };
    let visible = !window.is_visible().unwrap_or(false);
    if prompter::set_prompter_visible(app.clone(), visible).is_ok() {
        let _ = app.emit(VISIBILITY_EVENT, visible);
    }
}

pub fn register(app: &mut App) -> tauri::Result<()> {
    app.handle().plugin(
        tauri_plugin_global_shortcut::Builder::new()
            .with_handler(|app, pressed, event| {
                if event.state() != ShortcutState::Pressed {
                    return;
                }
                for (code, action) in &BINDINGS {
                    if *pressed != shortcut(*code) {
                        continue;
                    }
                    match action {
                        Action::Command(cmd) => {
                            let _ = app.emit(COMMAND_EVENT, *cmd);
                        }
                        Action::ToggleVisible => toggle_prompter(app),
                    }
                }
            })
            .build(),
    )?;

    // Another app may already own a combination; keep going without it.
    for (code, _) in &BINDINGS {
        if let Err(err) = app.global_shortcut().register(shortcut(*code)) {
            eprintln!("Promptu: could not register shortcut {code:?}: {err}");
        }
    }
    Ok(())
}
