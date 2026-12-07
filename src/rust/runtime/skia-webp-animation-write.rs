use crate::jayess_skia_image_data::{pixel_count, Bytes};
use crate::jayess_skia_image_transform::failure;
use crate::jayess_skia_image_webp::encode;
use crate::jayess_skia_raster::RasterSurface;
use std::{cell::RefCell, fs, rc::Rc};

fn put_u24(target: &mut Vec<u8>, value: u32) {
    target.extend_from_slice(&value.to_le_bytes()[..3]);
}

fn write_chunk(out: &mut Vec<u8>, tag: &[u8; 4], payload: &[u8], operation: &str) {
    let length = u32::try_from(payload.len()).unwrap_or_else(|_| failure(operation, "WebP chunk is too large"));
    out.extend_from_slice(tag);
    out.extend(length.to_le_bytes());
    out.extend_from_slice(payload);
    if length % 2 != 0 { out.push(0); }
}

fn lossless_payload(mut data: &[u8]) -> Option<&[u8]> {
    data = data.get(12..)?;
    while let Some((header, tail)) = data.split_at_checked(8) {
        let length = u32::from_le_bytes(header[4..8].try_into().ok()?) as usize;
        let payload = tail.get(..length)?;
        if &header[..4] == b"VP8L" { return Some(payload); }
        data = tail.get(length.checked_add(length % 2)?..)?;
    }
    None
}

fn animation(frames: Vec<(RasterSurface, f64)>, loops: f64, operation: &str) -> Vec<u8> {
    let Some((first, _)) = frames.first() else { failure(operation, "expected at least one frame"); };
    if !(0.0..=65535.0).contains(&loops) || loops.fract() != 0.0 {
        failure(operation, "loopCount must be a whole number from 0 to 65535");
    }
    let (width, height) = { let first = first.borrow(); (first.width(), first.height()) };
    let pixels = pixel_count(width, height, operation);
    if frames.len() > 33_554_432 / pixels { failure(operation, "animation exceeds the total decoded pixel limit"); }
    let mut out = b"RIFF\0\0\0\0WEBP".to_vec();
    let mut extended = vec![0x12, 0, 0, 0]; // Alpha and animation flags.
    put_u24(&mut extended, width as u32 - 1);
    put_u24(&mut extended, height as u32 - 1);
    write_chunk(&mut out, b"VP8X", &extended, operation);
    let mut settings = vec![0; 4]; // Transparent background.
    settings.extend((loops as u16).to_le_bytes());
    write_chunk(&mut out, b"ANIM", &settings, operation);
    for (frame, duration) in frames {
        if { let frame = frame.borrow(); (frame.width(), frame.height()) != (width, height) } {
            failure(operation, "all frames must have the same dimensions");
        }
        if !(1.0..=16_777_215.0).contains(&duration) || duration.fract() != 0.0 {
            failure(operation, "frame duration must be a positive whole millisecond value in range");
        }
        let encoded = encode(frame, operation);
        let payload = lossless_payload(&encoded).unwrap_or_else(|| failure(operation, "missing lossless frame data"));
        let mut chunk = vec![0; 6]; // Frame origin.
        put_u24(&mut chunk, width as u32 - 1);
        put_u24(&mut chunk, height as u32 - 1);
        put_u24(&mut chunk, duration as u32);
        chunk.push(2); // Each frame replaces the whole canvas.
        write_chunk(&mut chunk, b"VP8L", payload, operation);
        write_chunk(&mut out, b"ANMF", &chunk, operation);
    }
    let size = u32::try_from(out.len() - 8).unwrap_or_else(|_| failure(operation, "WebP file is too large"));
    out[4..8].copy_from_slice(&size.to_le_bytes());
    out
}

pub(crate) fn encode_animated_webp(frames: Vec<(RasterSurface, f64)>, loops: f64) -> Bytes {
    Rc::new(RefCell::new(animation(frames, loops, "encodeAnimatedWebp")))
}

pub(crate) fn save_animated_webp(frames: Vec<(RasterSurface, f64)>, path: Rc<str>, loops: f64) -> bool {
    fs::write(path.as_ref(), animation(frames, loops, "saveAnimatedWebp")).is_ok()
}
