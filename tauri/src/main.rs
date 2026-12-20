mod commands;

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![commands::convert::convert_image])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
