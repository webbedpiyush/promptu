//! Menu bar (macOS) / system tray (Windows, Linux) icon, so Promptu can be
//! driven and found again while the editor is behind other windows.

use tauri::image::Image;
use tauri::menu::{Menu, MenuItem, PredefinedMenuItem};
use tauri::tray::TrayIconBuilder;
use tauri::{App, AppHandle, Emitter, Manager};

use crate::shortcuts::{toggle_prompter, COMMAND_EVENT};

fn open_editor(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.unminimize();
        let _ = window.show();
        let _ = window.set_focus();
    }
}

pub fn create(app: &mut App) -> tauri::Result<()> {
    let menu = Menu::with_items(
        app,
        &[
            &MenuItem::with_id(app, "editor", "Open Promptu", true, None::<&str>)?,
            &PredefinedMenuItem::separator(app)?,
            &MenuItem::with_id(app, "play", "Play / Pause", true, Some("Ctrl+Alt+Space"))?,
            &MenuItem::with_id(app, "top", "Back to the Top", true, Some("Ctrl+Alt+R"))?,
            &MenuItem::with_id(app, "prompter", "Show / Hide Prompter", true, Some("Ctrl+Alt+H"))?,
            &PredefinedMenuItem::separator(app)?,
            &MenuItem::with_id(app, "quit", "Quit Promptu", true, None::<&str>)?,
        ],
    )?;

    // macOS: a black template image that the menu bar tints for light/dark mode.
    // Windows/Linux taskbars are often dark, so use the full-colour app icon there.
    let tray = TrayIconBuilder::with_id("promptu");
    #[cfg(target_os = "macos")]
    let tray = tray.icon_templated(Image::from_bytes(include_bytes!("../icons/tray.png"))?);
    #[cfg(not(target_os = "macos"))]
    let tray = tray.icon(Image::from_bytes(include_bytes!("../icons/32x32.png"))?);

    tray
        .tooltip("Promptu")
        .menu(&menu)
        .show_menu_on_left_click(true)
        .on_menu_event(|app, event| match event.id().as_ref() {
            "editor" => open_editor(app),
            "play" => {
                let _ = app.emit(COMMAND_EVENT, "toggle");
            }
            "top" => {
                let _ = app.emit(COMMAND_EVENT, "restart");
            }
            "prompter" => toggle_prompter(app),
            "quit" => app.exit(0),
            _ => {}
        })
        .build(app)?;
    Ok(())
}
