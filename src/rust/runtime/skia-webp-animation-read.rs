use crate::jayess_skia_image_data::{pixel_count, read_file, Bytes};
use crate::jayess_skia_image_transform::failure;
use crate::jayess_skia_image_webp::{decoded_raster, decoder};
use crate::jayess_skia_raster::RasterSurface;
use jayess_image_webp::LoopCount;
use std::{cell::RefCell, rc::Rc};

type Frame = Rc<RefCell<(RasterSurface, f64)>>;
type Animation = Rc<RefCell<(f64, f64, f64, Rc<Vec<Frame>>)>>;

fn decode(bytes: &[u8], operation: &str) -> Animation {
    let mut decoder = decoder(bytes, operation);
    if !decoder.is_animated() { failure(operation, "expected animated WebP data"); }
    let (width, height) = decoder.dimensions();
    let width = i32::try_from(width).unwrap_or_else(|_| failure(operation, "WebP width is out of range"));
    let height = i32::try_from(height).unwrap_or_else(|_| failure(operation, "WebP height is out of range"));
    let pixels = pixel_count(width, height, operation);
    let count = decoder.num_frames();
    if count == 0 || pixels as u64 * u64::from(count) > 33_554_432 {
        failure(operation, "animation exceeds the total decoded pixel limit");
    }
    let loops = match decoder.loop_count() {
        LoopCount::Forever => 0,
        LoopCount::Times(count) => count.get(),
    };
    decoder.set_memory_limit(256 * 1024 * 1024);
    let alpha = decoder.has_alpha();
    let mut output = vec![0; pixels * if alpha { 4 } else { 3 }];
    let mut frames = Vec::new();
    for _ in 0..count {
        let duration = decoder.read_frame(&mut output).unwrap_or_else(|error| failure(operation, &error.to_string()));
        let image = decoded_raster(width, height, output.clone(), alpha, operation);
        frames.push(Rc::new(RefCell::new((image, duration.into()))));
    }
    Rc::new(RefCell::new((width.into(), height.into(), loops.into(), Rc::new(frames))))
}

pub(crate) fn decode_animated_webp(bytes: Bytes) -> Animation {
    decode(&bytes.borrow(), "decodeAnimatedWebp")
}

pub(crate) fn load_animated_webp(path: Rc<str>) -> Animation {
    let operation = "loadAnimatedWebp";
    decode(read_file(&path, operation).as_bytes(), operation)
}
