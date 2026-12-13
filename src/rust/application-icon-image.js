export function iconImageSource() {
  return `
use jayess_icon_image::{DynamicImage, ExtendedColorType, ImageEncoder, ImageReader, RgbaImage};
use jayess_icon_image::codecs::png::PngEncoder;
use jayess_icon_image::imageops::{FilterType, overlay};

pub fn load(path: &str) -> Result<DynamicImage, Box<dyn std::error::Error>> {
    Ok(ImageReader::open(path)?.with_guessed_format()?.decode()?)
}

pub fn frame(source: &DynamicImage, size: u32) -> RgbaImage {
    let resized = source.resize(size, size, FilterType::Lanczos3).into_rgba8();
    let mut canvas = RgbaImage::new(size, size);
    let left = i64::from((size - resized.width()) / 2);
    let top = i64::from((size - resized.height()) / 2);
    overlay(&mut canvas, &resized, left, top);
    canvas
}

pub fn png(source: &DynamicImage, size: u32) -> Result<Vec<u8>, jayess_icon_image::ImageError> {
    let image = frame(source, size);
    let mut bytes = Vec::new();
    PngEncoder::new(&mut bytes).write_image(image.as_raw(), size, size, ExtendedColorType::Rgba8)?;
    Ok(bytes)
}
`;
}
