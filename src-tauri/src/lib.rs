mod platform;
mod prompter;
mod shortcuts;
mod storage;
mod tray;

use tauri::{Manager, WindowEvent};

pub fn run() {
    let builder = tauri::Builder::default();
    #[cfg(target_os = "macos")]
    let builder = builder.plugin(tauri_nspanel::init());

    builder
        .manage(prompter::Placement::default())
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            let window = prompter::create(app.handle())?;
            platform::init_prompter(&window)?;
            shortcuts::register(app)?;
            tray::create(app)?;
            // The editor holds private notes too, so keep it out of captures as well.
            if let Some(main) = app.get_webview_window("main") {
                let _ = main.set_content_protected(true);
            }
            Ok(())
        })
        // The prompter is a hidden helper window, so it would keep the app alive
        // with nothing on screen. Closing the editor quits Promptu.
        .on_window_event(|window, event| {
            match event {
                WindowEvent::Destroyed if window.label() == "main" => window.app_handle().exit(0),
                WindowEvent::Moved(pos) if window.label() == prompter::LABEL => {
                    prompter::on_moved(window.app_handle(), *pos)
                }
                _ => {}
            }
        })
        .invoke_handler(tauri::generate_handler![
            prompter::layout_prompter,
            prompter::set_prompter_visible,
            prompter::set_capture_hidden,
            prompter::set_click_through,
            prompter::screen_info,
            storage::list_scripts,
            storage::read_script,
            storage::save_script,
            storage::delete_script,
            storage::open_scripts_folder,
            storage::load_settings,
            storage::save_settings,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Promptu");
}
