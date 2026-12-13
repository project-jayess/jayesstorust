export function desktopIconSource() {
  return `
use super::image;
use jayess_icon_image::DynamicImage;
use std::path::Path;

pub fn stage(path: &str, os: &str, directory: &Path) -> Result<(), Box<dyn std::error::Error>> {
    let source = image::load(path)?;
    if os == "macos" {
        std::fs::write(directory.join("jayess_app_icon.icns"), icns(&source)?)?;
    } else {
        std::fs::write(directory.join("jayess_app_icon.png"), image::png(&source, 256)?)?;
    }
    Ok(())
}

fn icns(source: &DynamicImage) -> Result<Vec<u8>, Box<dyn std::error::Error>> {
    let mut bytes = b"icns\\0\\0\\0\\0".to_vec();
    for (tag, size) in [
        (b"icp4", 16), (b"icp5", 32), (b"icp6", 64), (b"ic07", 128),
        (b"ic08", 256), (b"ic09", 512), (b"ic10", 1024),
    ] {
        let png = image::png(source, size)?;
        bytes.extend_from_slice(tag);
        bytes.extend_from_slice(&u32::try_from(png.len() + 8)?.to_be_bytes());
        bytes.extend_from_slice(&png);
    }
    let size = u32::try_from(bytes.len())?.to_be_bytes();
    bytes[4..8].copy_from_slice(&size);
    Ok(bytes)
}
`;
}
