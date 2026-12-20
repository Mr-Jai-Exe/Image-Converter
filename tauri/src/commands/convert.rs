use std::io::Cursor;

use image::{DynamicImage, ImageFormat, ImageEncoder};
use image::codecs::jpeg::JpegEncoder;

/// Core conversion logic: decode image bytes, re-encode to target format.
pub fn convert_image_bytes(
    bytes: &[u8],
    format: &str,
    quality: u8,
) -> Result<Vec<u8>, String> {
    let img = image::load_from_memory(bytes)
        .map_err(|e| format!("failed to decode image: {}", e))?;

    let mut buf = Vec::new();
    let output_format = match format {
        "png" => ImageFormat::Png,
        "jpg" | "jpeg" => ImageFormat::Jpeg,
        "webp" => ImageFormat::WebP,
        "gif" => ImageFormat::Gif,
        "bmp" => ImageFormat::Bmp,
        "tiff" => ImageFormat::Tiff,
        _ => return Err(format!("unsupported format: {}", format)),
    };

    match output_format {
        ImageFormat::Jpeg => {
            encode_jpeg(&img, &mut buf, quality)
                .map_err(|e| format!("failed to encode jpeg: {}", e))?;
        }
        _ => {
            let mut cursor = Cursor::new(&mut buf);
            img.write_to(&mut cursor, output_format)
                .map_err(|e| format!("failed to encode image: {}", e))?;
        }
    }

    Ok(buf)
}

/// Encode as JPEG with quality control.
fn encode_jpeg(img: &DynamicImage, buf: &mut Vec<u8>, quality: u8) -> Result<(), String> {
    let rgb = img.to_rgb8();
    let mut encoder = JpegEncoder::new_with_quality(buf, quality);
    encoder
        .write_image(&rgb, rgb.width(), rgb.height(), image::ColorType::Rgb8.into())
        .map_err(|e| format!("jpeg encode error: {}", e))?;
    Ok(())
}

#[tauri::command]
pub fn convert_image(bytes: Vec<u8>, format: String, quality: u8) -> Result<Vec<u8>, String> {
    convert_image_bytes(&bytes, &format, quality)
}
