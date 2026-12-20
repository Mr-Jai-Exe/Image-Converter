/// Core conversion logic: decode image bytes, re-encode to target format.
pub fn convert_image_bytes(
    bytes: &[u8],
    format: &str,
    _quality: u8,
) -> Result<Vec<u8>, String> {
    let img = image::load_from_memory(bytes)
        .map_err(|e| format!("failed to decode image: {}", e))?;

    let mut buf = Vec::new();
    let output_format = match format {
        "png" => image::ImageFormat::Png,
        "jpg" | "jpeg" => image::ImageFormat::Jpeg,
        "webp" => image::ImageFormat::WebP,
        "gif" => image::ImageFormat::Gif,
        "bmp" => image::ImageFormat::Bmp,
        "tiff" => image::ImageFormat::Tiff,
        _ => return Err(format!("unsupported format: {}", format)),
    };

    let mut cursor = std::io::Cursor::new(&mut buf);
    img.write_to(&mut cursor, output_format)
        .map_err(|e| format!("failed to encode image: {}", e))?;

    Ok(buf)
}
