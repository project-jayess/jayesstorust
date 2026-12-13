export function iconCodecSource(ico) {
  if (ico) {
    return `
pub fn load(path: &str) -> Result<Vec<u8>, Box<dyn std::error::Error>> {
    Ok(std::fs::read(path)?)
}
`;
  }
  return `
use super::image;
use jayess_icon_image::ExtendedColorType;
use jayess_icon_image::codecs::ico::{IcoEncoder, IcoFrame};

pub fn load(path: &str) -> Result<Vec<u8>, Box<dyn std::error::Error>> {
    let source = image::load(path)?;
    let mut frames = Vec::new();
    for size in [16, 24, 32, 48, 64, 128, 256] {
        let canvas = image::frame(&source, size);
        frames.push(IcoFrame::as_png(canvas.as_raw(), size, size, ExtendedColorType::Rgba8)?);
    }
    let mut icon = Vec::new();
    IcoEncoder::new(&mut icon).encode_images(&frames)?;
    Ok(icon)
}
`;
}
