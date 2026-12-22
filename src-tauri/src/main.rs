#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

#[tauri::command]
fn get_native_input_capabilities() -> serde_json::Value {
    serde_json::json!({
        "os": "windows",
        "precisionTouchpadSupport": true,
        "rawPointerApi": "windows-raw-input"
    })
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![get_native_input_capabilities])
        .run(tauri::generate_context!())
        .expect("error while running Gesture City");
}
