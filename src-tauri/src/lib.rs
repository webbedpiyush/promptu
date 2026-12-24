mod platform;
mod prompter;

use tauri::Manager;

pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            let window = prompter::create(app.handle())?;
            platform::prepare_prompter(&window);
            // The editor holds private notes too, so keep it out of captures as well.
            if let Some(main) = app.get_webview_window("main") {
                let _ = main.set_content_protected(true);
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            prompter::layout_prompter,
            prompter::set_prompter_visible,
            prompter::set_capture_hidden,
            prompter::set_click_through,
            prompter::screen_info,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Promptu");
}
