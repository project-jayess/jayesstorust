use std::{cell::RefCell, rc::Rc};

pub(crate) type VideoFrame = Rc<RefCell<(f64, f64, Rc<RefCell<Vec<u8>>>)>>;

pub(crate) fn frame_size(width: u32, height: u32) -> Result<usize, &'static str> {
    let pixels = u64::from(width) * u64::from(height);
    if pixels == 0 || pixels > 16_777_216 {
        return Err("invalid video frame dimensions");
    }
    Ok(pixels as usize * 4)
}

pub(crate) fn bgra_frame(
    width: u32,
    height: u32,
    stride: usize,
    bytes: &[u8],
) -> Result<VideoFrame, &'static str> {
    let length = frame_size(width, height)?;
    let row_width = width as usize * 4;
    let required = stride
        .checked_mul(height as usize - 1)
        .and_then(|start| start.checked_add(row_width));
    if stride < row_width || !required.is_some_and(|required| bytes.len() >= required) {
        return Err("invalid video frame stride or data length");
    }
    let mut rgba = Vec::with_capacity(length);
    for row in bytes.chunks(stride).take(height as usize) {
        for pixel in row[..row_width].chunks_exact(4) {
            rgba.extend_from_slice(&[pixel[2], pixel[1], pixel[0], 255]);
        }
    }
    Ok(Rc::new(RefCell::new((
        width.into(),
        height.into(),
        Rc::new(RefCell::new(rgba)),
    ))))
}
