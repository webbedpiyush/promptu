//! Scripts are plain Markdown files in a folder the user can open
//! (Documents/Promptu); settings are one JSON file in the app config dir.

use std::fs;
use std::path::{Path, PathBuf};
use std::time::UNIX_EPOCH;

use serde::Serialize;
use tauri::{AppHandle, Manager};
use tauri_plugin_opener::OpenerExt;

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ScriptMeta {
    /// The file name, e.g. "Monday update.md". Used as the script's id.
    pub id: String,
    pub title: String,
    /// Last modified, in milliseconds since the Unix epoch.
    pub modified: u64,
}

fn scripts_dir(app: &AppHandle) -> Result<PathBuf, String> {
    let dir = app
        .path()
        .document_dir()
        .or_else(|_| app.path().app_data_dir())
        .map_err(|e| e.to_string())?
        .join("Promptu");
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    Ok(dir)
}

/// Only plain "*.md" file names inside the scripts folder are accepted as ids.
fn script_path(app: &AppHandle, id: &str) -> Result<PathBuf, String> {
    let valid = id.ends_with(".md")
        && !id.starts_with('.')
        && !id.contains(['/', '\\'])
        && Path::new(id).file_name().and_then(|n| n.to_str()) == Some(id);
    if !valid {
        return Err(format!("invalid script id: {id}"));
    }
    Ok(scripts_dir(app)?.join(id))
}

/// Turn a title into a safe file name stem.
fn file_stem_for(title: &str) -> String {
    let cleaned: String = title
        .chars()
        .map(|c| if "/\\:*?\"<>|".contains(c) || c.is_control() { ' ' } else { c })
        .collect();
    let cleaned = cleaned
        .split_whitespace()
        .filter(|w| !w.chars().all(|c| c == '.'))
        .collect::<Vec<_>>()
        .join(" ");
    let cleaned = cleaned.trim_start_matches('.').trim();
    let stem: String = cleaned.chars().take(80).collect();
    if stem.is_empty() { "Untitled".into() } else { stem }
}

fn meta(path: &Path) -> Option<ScriptMeta> {
    let id = path.file_name()?.to_str()?.to_string();
    let title = path.file_stem()?.to_str()?.to_string();
    let modified = fs::metadata(path)
        .and_then(|m| m.modified())
        .ok()
        .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0);
    Some(ScriptMeta { id, title, modified })
}

#[tauri::command]
pub fn list_scripts(app: AppHandle) -> Result<Vec<ScriptMeta>, String> {
    let mut scripts: Vec<ScriptMeta> = fs::read_dir(scripts_dir(&app)?)
        .map_err(|e| e.to_string())?
        .filter_map(|entry| entry.ok().map(|e| e.path()))
        .filter(|p| p.is_file() && p.extension().is_some_and(|e| e == "md"))
        .filter(|p| !p.file_name().and_then(|n| n.to_str()).unwrap_or(".").starts_with('.'))
        .filter_map(|p| meta(&p))
        .collect();
    scripts.sort_by(|a, b| b.modified.cmp(&a.modified));
    Ok(scripts)
}

#[tauri::command]
pub fn read_script(app: AppHandle, id: String) -> Result<String, String> {
    fs::read_to_string(script_path(&app, &id)?).map_err(|e| e.to_string())
}

/// Save a script. A new title renames the file; `id: None` creates a new one.
#[tauri::command]
pub fn save_script(
    app: AppHandle,
    id: Option<String>,
    title: String,
    body: String,
) -> Result<ScriptMeta, String> {
    let dir = scripts_dir(&app)?;
    let old = id.map(|id| script_path(&app, &id)).transpose()?;
    let stem = file_stem_for(&title);

    // Keep the current file if the title still maps to it; otherwise find a free name.
    let mut target = dir.join(format!("{stem}.md"));
    let mut n = 2;
    while target.exists() && Some(&target) != old.as_ref() {
        target = dir.join(format!("{stem} {n}.md"));
        n += 1;
    }

    fs::write(&target, body).map_err(|e| e.to_string())?;
    if let Some(old) = old {
        if old != target && old.exists() {
            fs::remove_file(old).map_err(|e| e.to_string())?;
        }
    }
    meta(&target).ok_or_else(|| "could not read saved script".into())
}

/// Move a script into a ".trash" folder next to the scripts instead of deleting it.
#[tauri::command]
pub fn delete_script(app: AppHandle, id: String) -> Result<(), String> {
    let path = script_path(&app, &id)?;
    let trash = scripts_dir(&app)?.join(".trash");
    fs::create_dir_all(&trash).map_err(|e| e.to_string())?;
    let stamp = std::time::SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0);
    fs::rename(&path, trash.join(format!("{stamp} {id}"))).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn open_scripts_folder(app: AppHandle) -> Result<(), String> {
    let dir = scripts_dir(&app)?;
    app.opener()
        .open_path(dir.to_string_lossy(), None::<&str>)
        .map_err(|e| e.to_string())
}

fn settings_path(app: &AppHandle) -> Result<PathBuf, String> {
    let dir = app.path().app_config_dir().map_err(|e| e.to_string())?;
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    Ok(dir.join("settings.json"))
}

/// The frontend owns the settings shape; the backend just stores the JSON.
#[tauri::command]
pub fn load_settings(app: AppHandle) -> Result<serde_json::Value, String> {
    match fs::read_to_string(settings_path(&app)?) {
        Ok(text) => Ok(serde_json::from_str(&text).unwrap_or(serde_json::Value::Null)),
        Err(_) => Ok(serde_json::Value::Null),
    }
}

#[tauri::command]
pub fn save_settings(app: AppHandle, settings: serde_json::Value) -> Result<(), String> {
    let text = serde_json::to_string_pretty(&settings).map_err(|e| e.to_string())?;
    fs::write(settings_path(&app)?, text).map_err(|e| e.to_string())
}

#[cfg(test)]
mod tests {
    use super::file_stem_for;

    #[test]
    fn titles_become_safe_file_names() {
        assert_eq!(file_stem_for("Monday update"), "Monday update");
        assert_eq!(file_stem_for("../../etc/passwd"), "etc passwd");
        assert_eq!(file_stem_for("a:b*c?"), "a b c");
        assert_eq!(file_stem_for("   "), "Untitled");
        assert_eq!(file_stem_for(".hidden"), "hidden");
        assert_eq!(file_stem_for(&"x".repeat(200)).len(), 80);
    }
}
