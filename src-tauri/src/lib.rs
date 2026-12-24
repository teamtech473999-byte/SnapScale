use image::ImageReader;
use serde::Serialize;
use std::{fs, path::{Path, PathBuf}};
use tauri::Manager;

#[derive(Serialize)]
struct ConvertResult { output_path: String, width: u32, height: u32, bytes: u64 }

#[tauri::command]
fn convert_to_png(input_path: String, output_dir: String) -> Result<ConvertResult, String> {
    let input = PathBuf::from(&input_path);
    let out_dir = PathBuf::from(&output_dir);
    if !input.is_file() { return Err("The selected input file does not exist.".into()); }
    fs::create_dir_all(&out_dir).map_err(|e| format!("Cannot create output folder: {e}"))?;
    let reader = ImageReader::open(&input).map_err(|e| format!("Cannot open image: {e}"))?;
    let decoded = reader.with_guessed_format().map_err(|e| format!("Cannot detect image format: {e}"))?
        .decode().map_err(|e| format!("Unsupported or corrupted image: {e}"))?;
    let (width,height) = (decoded.width(), decoded.height());
    let stem = input.file_stem().and_then(|s|s.to_str()).unwrap_or("image");
    let mut output = out_dir.join(format!("{stem}.png"));
    let mut n = 2;
    while output.exists() { output = out_dir.join(format!("{stem}_{n}.png")); n += 1; }
    let temp = output.with_extension("png.tmp");
    decoded.save_with_format(&temp, image::ImageFormat::Png).map_err(|e| format!("PNG encoding failed: {e}"))?;
    fs::rename(&temp,&output).map_err(|e| { let _=fs::remove_file(&temp); format!("Cannot finalize output: {e}") })?;
    let bytes = fs::metadata(&output).map_err(|e|e.to_string())?.len();
    Ok(ConvertResult { output_path: output.to_string_lossy().into_owned(), width, height, bytes })
}

#[tauri::command]
fn open_folder(path: String) -> Result<(), String> {
    let p = Path::new(&path);
    if !p.is_dir() { return Err("Output folder does not exist.".into()); }
    #[cfg(target_os="windows")]
    std::process::Command::new("explorer").arg(p).spawn().map_err(|e|e.to_string())?;
    #[cfg(target_os="macos")]
    std::process::Command::new("open").arg(p).spawn().map_err(|e|e.to_string())?;
    #[cfg(target_os="linux")]
    std::process::Command::new("xdg-open").arg(p).spawn().map_err(|e|e.to_string())?;
    Ok(())
}

pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![convert_to_png, open_folder])
        .run(tauri::generate_context!())
        .expect("error while running SnapScale");
}
