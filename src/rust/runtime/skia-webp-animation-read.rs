use crate::jayess_skia_image_data::{read_file, Bytes};
use crate::jayess_skia_image_transform::failure;
use crate::jayess_skia_image_webp::decoded_raster;
use crate::jayess_skia_raster::RasterSurface;
use jayess_image_webp::{LoopCount, WebPDecoder};
use std::{cell::RefCell, io::Cursor, rc::Rc};

type Frame = Rc<RefCell<(RasterSurface, f64)>>;
type Animation = Rc<RefCell<(f64, f64, f64, Rc<Vec<Frame>>)>>;

pub(crate) struct WebpFrames {
    width: i32,
    height: i32,
    loops: u16,
    pub(crate) frames: Vec<(RasterSurface, u32)>,
}

pub(crate) fn read_frames(bytes: &[u8], operation: &str, animation_only: bool) -> Result<WebpFrames, String> {
    let mut decoder = WebPDecoder::new(Cursor::new(bytes)).map_err(|error| error.to_string())?;
    let animated = decoder.is_animated();
    if animation_only && !animated { return Err("expected animated WebP data".into()); }
    let (width, height) = decoder.dimensions();
    let pixels = u64::from(width) * u64::from(height);
    if pixels == 0 || pixels > 16_777_216 { return Err("image dimensions exceed the raster pixel limit".into()); }
    let count = if animated { decoder.num_frames() } else { 1 };
    if count == 0 || pixels * u64::from(count) > 33_554_432 {
        return Err("animation exceeds the total decoded pixel limit".into());
    }
    let loops = match decoder.loop_count() {
        LoopCount::Forever => 0,
        LoopCount::Times(count) => count.get(),
    };
    decoder.set_memory_limit(256 * 1024 * 1024);
    let alpha = decoder.has_alpha();
    let mut output = vec![0; pixels as usize * if alpha { 4 } else { 3 }];
    let mut frames = Vec::new();
    for _ in 0..count {
        let duration = if animated {
            decoder.read_frame(&mut output).map_err(|error| error.to_string())?
        } else {
            decoder.read_image(&mut output).map_err(|error| error.to_string())?;
            1
        };
        let image = decoded_raster(width as i32, height as i32, output.clone(), alpha, operation);
        frames.push((image, duration));
    }
    Ok(WebpFrames { width: width as i32, height: height as i32, loops, frames })
}

fn decode(bytes: &[u8], operation: &str) -> Animation {
    let WebpFrames { width, height, loops, frames } = read_frames(bytes, operation, true)
        .unwrap_or_else(|error| failure(operation, &error));
    let frames = frames.into_iter().map(|(image, duration)| Rc::new(RefCell::new((image, duration.into())))).collect();
    Rc::new(RefCell::new((width.into(), height.into(), loops.into(), Rc::new(frames))))
}

pub(crate) fn decode_animated_webp(bytes: Bytes) -> Animation {
    decode(&bytes.borrow(), "decodeAnimatedWebp")
}

pub(crate) fn load_animated_webp(path: Rc<str>) -> Animation {
    let operation = "loadAnimatedWebp";
    decode(read_file(&path, operation).as_bytes(), operation)
}
