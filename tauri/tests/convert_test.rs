use std::io::Cursor;

use image::ImageFormat;

use image_converter::convert_image_bytes;

#[test]
fn converts_png_to_jpeg() {
    let img = image::RgbaImage::from_pixel(10, 10, image::Rgba([255, 0, 0, 255]));
    let dynamic = image::DynamicImage::ImageRgba8(img);
    let mut png_buf = Vec::new();
    dynamic
        .write_to(&mut Cursor::new(&mut png_buf), ImageFormat::Png)
        .expect("encode test png");

    let result = convert_image_bytes(&png_buf, "jpg", 80);
    assert!(result.is_ok(), "conversion should succeed");

    let jpeg = result.unwrap();
    assert!(!jpeg.is_empty(), "output should be non-empty");
    assert_eq!(jpeg[0], 0xFF, "JPEG magic byte 0");
    assert_eq!(jpeg[1], 0xD8, "JPEG magic byte 1");
}

#[test]
fn invalid_input_returns_error() {
    let result = convert_image_bytes(b"not an image", "jpg", 80);
    assert!(result.is_err(), "invalid input should return error");
}

#[test]
fn unsupported_format_returns_error() {
    let img = image::RgbaImage::from_pixel(10, 10, image::Rgba([255, 0, 0, 255]));
    let dynamic = image::DynamicImage::ImageRgba8(img);
    let mut png_buf = Vec::new();
    dynamic
        .write_to(&mut Cursor::new(&mut png_buf), ImageFormat::Png)
        .expect("encode test png");

    let result = convert_image_bytes(&png_buf, "xyz", 80);
    assert!(result.is_err(), "unsupported format should return error");
}

#[test]
fn jpeg_quality_affects_output_size() {
    let img = image::RgbaImage::from_pixel(100, 100, image::Rgba([255, 128, 0, 255]));
    let dynamic = image::DynamicImage::ImageRgba8(img);
    let mut png_buf = Vec::new();
    dynamic
        .write_to(&mut Cursor::new(&mut png_buf), ImageFormat::Png)
        .expect("encode test png");

    let low = convert_image_bytes(&png_buf, "jpg", 10).unwrap();
    let high = convert_image_bytes(&png_buf, "jpg", 95).unwrap();

    assert!(
        high.len() > low.len(),
        "higher quality should produce larger output: low={} bytes, high={} bytes",
        low.len(),
        high.len()
    );
}
