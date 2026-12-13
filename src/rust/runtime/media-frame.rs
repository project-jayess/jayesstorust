use crate::jayess_skia_raster::{create_canvas, RasterSurface};
use skia_safe::{AlphaType, ColorType, ImageInfo};

pub(crate) fn frame_size(width: u32, height: u32) -> Result<usize, &'static str> {
    let pixels = u64::from(width) * u64::from(height);
    if pixels == 0 || pixels > 16_777_216 { return Err("invalid video frame dimensions"); }
    Ok(pixels as usize * 4)
}

pub(crate) fn bgra_frame(width: u32, height: u32, stride: usize, bytes: &[u8]) -> Result<RasterSurface, &'static str> {
    frame_size(width, height)?;
    if stride < width as usize * 4 { return Err("invalid video frame stride"); }
    let dimensions = (width as i32, height as i32);
    let info = ImageInfo::new(dimensions, ColorType::BGRA8888, AlphaType::Opaque, None);
    let frame = create_canvas(width.into(), height.into());
    if !frame.borrow_mut().canvas().write_pixels(&info, bytes, stride, (0, 0)) {
        return Err("could not copy video pixels to Skia");
    }
    Ok(frame)
}
