//! Per-OS window tweaks that Tauri doesn't cover.
//!
//! Hiding from screen capture itself is Tauri's `set_content_protected`:
//! `WDA_EXCLUDEFROMCAPTURE` on Windows, `NSWindow.sharingType = .none` on macOS.
//! Linux has no equivalent (see docs/research.md).

use serde::Serialize;
use tauri::WebviewWindow;

/// What the frontend needs to know about the screen the prompter is on.
#[derive(Debug, Clone, Copy, Default, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ScreenInfo {
    /// Height of the camera housing / menu bar strip at the top, in logical px.
    /// The prompter keeps this area empty so the text starts below the notch.
    pub top_inset: f64,
    /// Width of the notch in logical px, or 0 when the screen has none.
    pub notch_width: f64,
    /// Whether this OS can keep the window out of screen capture.
    pub capture_hiding_supported: bool,
}

#[cfg(target_os = "macos")]
mod mac {
    use super::ScreenInfo;
    use objc2_app_kit::{NSWindowCollectionBehavior, NSWindowStyleMask};
    use tauri::WebviewWindow;
    use tauri_nspanel::{tauri_panel, WebviewWindowExt};

    tauri_panel! {
        panel!(PrompterPanel {
            config: {
                can_become_key_window: false,
                can_become_main_window: false,
                is_floating_panel: true,
                hides_on_deactivate: false
            }
        })
    }

    /// Turn the prompter into a non-activating NSPanel: clicking it (to pause,
    /// or to scroll) doesn't bring Promptu forward or take focus away from the
    /// call or presentation app. Must run on the main thread.
    pub fn make_panel(window: &WebviewWindow) -> tauri::Result<()> {
        let panel = window.to_panel::<PrompterPanel>()?;
        if let Err(err) = panel.add_style_mask(NSWindowStyleMask::NonactivatingPanel) {
            eprintln!("Promptu: could not make the prompter non-activating: {err}");
        }
        Ok(())
    }

    /// NSMainMenuWindowLevel (24) + 1: above the menu bar, so the panel can sit
    /// in the notch area, but below menus and the screen saver.
    const ABOVE_MENU_BAR: isize = 25;

    fn ns_window(window: &WebviewWindow) -> Option<&objc2_app_kit::NSWindow> {
        let ptr = window.ns_window().ok()? as *mut objc2_app_kit::NSWindow;
        // SAFETY: Tauri returns the live NSWindow backing this webview window.
        unsafe { ptr.as_ref() }
    }

    pub fn prepare_prompter(window: &WebviewWindow) {
        let w = window.clone();
        let _ = window.run_on_main_thread(move || {
            if let Some(ns) = ns_window(&w) {
                ns.setLevel(ABOVE_MENU_BAR);
                ns.setCollectionBehavior(
                    NSWindowCollectionBehavior::CanJoinAllSpaces
                        | NSWindowCollectionBehavior::FullScreenAuxiliary
                        | NSWindowCollectionBehavior::Stationary
                        | NSWindowCollectionBehavior::IgnoresCycle,
                );
                ns.setHasShadow(false);
            }
        });
    }

    pub fn screen_info(window: &WebviewWindow) -> ScreenInfo {
        let (tx, rx) = std::sync::mpsc::channel();
        let w = window.clone();
        let _ = window.run_on_main_thread(move || {
            let mut info = ScreenInfo { capture_hiding_supported: true, ..Default::default() };
            if let Some(screen) = ns_window(&w).and_then(|ns| ns.screen()) {
                let frame = screen.frame();
                let visible = screen.visibleFrame();
                // Menu bar height: gap between the top of the screen and the top of the visible area.
                let menu_bar = (frame.origin.y + frame.size.height) - (visible.origin.y + visible.size.height);
                let notch_top = screen.safeAreaInsets().top;
                info.top_inset = notch_top.max(menu_bar).max(0.0);
                if notch_top > 0.0 {
                    let left = screen.auxiliaryTopLeftArea().size.width;
                    let right = screen.auxiliaryTopRightArea().size.width;
                    info.notch_width = (frame.size.width - left - right).max(0.0);
                }
            }
            let _ = tx.send(info);
        });
        rx.recv().unwrap_or(ScreenInfo { capture_hiding_supported: true, ..Default::default() })
    }
}

/// One-time setup when the prompter window is created (main thread).
pub fn init_prompter(window: &WebviewWindow) -> tauri::Result<()> {
    #[cfg(target_os = "macos")]
    mac::make_panel(window)?;
    prepare_prompter(window);
    Ok(())
}

pub fn prepare_prompter(window: &WebviewWindow) {
    #[cfg(target_os = "macos")]
    mac::prepare_prompter(window);
    #[cfg(not(target_os = "macos"))]
    let _ = window;
}

pub fn screen_info(window: &WebviewWindow) -> ScreenInfo {
    #[cfg(target_os = "macos")]
    return mac::screen_info(window);

    #[cfg(target_os = "windows")]
    {
        let _ = window;
        return ScreenInfo { capture_hiding_supported: true, ..Default::default() };
    }

    #[cfg(not(any(target_os = "macos", target_os = "windows")))]
    {
        let _ = window;
        ScreenInfo::default()
    }
}
