export function iconCodecSource(ico) {
  if (ico) {
    return `
pub fn load(path: &str) -> Result<Vec<u8>, Box<dyn std::error::Error>> {
    Ok(std::fs::read(path)?)
}
`;
  }
  return `
use jayess_icon_image::{ExtendedColorType, ImageReader, RgbaImage};
use jayess_icon_image::codecs::ico::{IcoEncoder, IcoFrame};
use jayess_icon_image::imageops::{FilterType, overlay};

pub fn load(path: &str) -> Result<Vec<u8>, Box<dyn std::error::Error>> {
    let source = ImageReader::open(path)?.with_guessed_format()?.decode()?;
    let mut frames = Vec::new();
    for size in [16, 24, 32, 48, 64, 128, 256] {
        let resized = source.resize(size, size, FilterType::Lanczos3).into_rgba8();
        let mut canvas = RgbaImage::new(size, size);
        let left = i64::from((size - resized.width()) / 2);
        let top = i64::from((size - resized.height()) / 2);
        overlay(&mut canvas, &resized, left, top);
        frames.push(IcoFrame::as_png(canvas.as_raw(), size, size, ExtendedColorType::Rgba8)?);
    }
    let mut icon = Vec::new();
    IcoEncoder::new(&mut icon).encode_images(&frames)?;
    Ok(icon)
}
`;
}
