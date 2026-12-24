//! The prompter panel: a borderless, transparent, always-on-top window
//! that is left out of screen capture.

use serde::Deserialize;
use tauri::{
    AppHandle, LogicalSize, Manager, PhysicalPosition, Runtime, WebviewUrl, WebviewWindow,
    WebviewWindowBuilder,
};

use crate::platform::{self, ScreenInfo};

pub const LABEL: &str = "prompter";

pub fn create<R: Runtime>(app: &AppHandle<R>) -> tauri::Result<WebviewWindow<R>> {
    let window = WebviewWindowBuilder::new(app, LABEL, WebviewUrl::App("prompter.html".into()))
        .title("Promptu Prompter")
        .inner_size(560.0, 200.0)
        .decorations(false)
        .transparent(true)
        .shadow(false)
        .resizable(false)
        .always_on_top(true)
        .visible_on_all_workspaces(true)
        .skip_taskbar(true)
        .content_protected(true)
        .focused(false)
        .focusable(false)
        // Let the first click on the panel pause/play even when another app is active.
        .accept_first_mouse(true)
        .visible(false)
        .build()?;
    Ok(window)
}

fn get(app: &AppHandle) -> Result<WebviewWindow, String> {
    app.get_webview_window(LABEL).ok_or_else(|| "prompter window is missing".to_string())
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PanelLayout {
    pub width: f64,
    pub height: f64,
    /// "camera": hang from the top-centre of the screen, under the camera.
    /// "free": keep wherever the user dragged it.
    pub placement: String,
}

/// Size the panel and, when docked, put it at the top-centre of its screen.
#[tauri::command]
pub fn layout_prompter(app: AppHandle, layout: PanelLayout) -> Result<ScreenInfo, String> {
    let window = get(&app)?;
    let info = platform::screen_info(&window);
    window
        .set_size(LogicalSize::new(layout.width, layout.height))
        .map_err(|e| e.to_string())?;

    if layout.placement == "camera" {
        let monitor = window
            .current_monitor()
            .ok()
            .flatten()
            .or_else(|| window.primary_monitor().ok().flatten())
            .ok_or("no monitor found")?;
        let scale = monitor.scale_factor();
        let pos = monitor.position();
        let size = monitor.size();
        let x = pos.x + ((size.width as f64 - layout.width * scale) / 2.0).round() as i32;
        window
            .set_position(PhysicalPosition::new(x, pos.y))
            .map_err(|e| e.to_string())?;
    }
    platform::prepare_prompter(&window);
    Ok(info)
}

#[tauri::command]
pub fn set_prompter_visible(app: AppHandle, visible: bool) -> Result<(), String> {
    let window = get(&app)?;
    if visible {
        window.show().map_err(|e| e.to_string())?;
        platform::prepare_prompter(&window);
    } else {
        window.hide().map_err(|e| e.to_string())?;
    }
    Ok(())
}

/// Hide (or show) both windows from screen sharing, screenshots and recordings.
#[tauri::command]
pub fn set_capture_hidden(app: AppHandle, hidden: bool) -> Result<(), String> {
    for window in app.webview_windows().values() {
        window.set_content_protected(hidden).map_err(|e| e.to_string())?;
    }
    Ok(())
}

/// Let clicks pass through the panel to the app underneath.
#[tauri::command]
pub fn set_click_through(app: AppHandle, enabled: bool) -> Result<(), String> {
    get(&app)?.set_ignore_cursor_events(enabled).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn screen_info(app: AppHandle) -> Result<ScreenInfo, String> {
    Ok(platform::screen_info(&get(&app)?))
}
