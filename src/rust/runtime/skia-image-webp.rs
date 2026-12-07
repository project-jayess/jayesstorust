use crate::jayess_skia_image_data::{pixel_count, read_file, read_rgba, rgba_raster, Bytes, Metadata};
use crate::jayess_skia_image_transform::failure;
use crate::jayess_skia_raster::RasterSurface;
use jayess_image_webp::{ColorType, WebPDecoder, WebPEncoder};
use skia_safe::AlphaType;
use std::{cell::RefCell, fs, io::Cursor, rc::Rc};

pub(crate) fn detects(bytes: &[u8]) -> bool {
    bytes.starts_with(b"RIFF") && bytes.get(8..12) == Some(b"WEBP")
}

pub(crate) fn decoder<'a>(bytes: &'a [u8], operation: &str) -> WebPDecoder<Cursor<&'a [u8]>> {
    WebPDecoder::new(Cursor::new(bytes)).unwrap_or_else(|error| failure(operation, &error.to_string()))
}

pub(crate) fn metadata(bytes: &[u8], operation: &str) -> Metadata {
    let (width, height) = decoder(bytes, operation).dimensions();
    Rc::new(RefCell::new((width.into(), height.into(), Rc::from("webp"))))
}

pub(crate) fn decode(bytes: &[u8], operation: &str) -> RasterSurface {
    let mut decoder = decoder(bytes, operation);
    let (width, height) = decoder.dimensions();
    let width = i32::try_from(width).unwrap_or_else(|_| failure(operation, "WebP width is out of range"));
    let height = i32::try_from(height).unwrap_or_else(|_| failure(operation, "WebP height is out of range"));
    let pixels = pixel_count(width, height, operation);
    decoder.set_memory_limit(256 * 1024 * 1024);
    let alpha = decoder.has_alpha();
    let mut output = vec![0; pixels * if alpha { 4 } else { 3 }];
    decoder.read_image(&mut output).unwrap_or_else(|error| failure(operation, &error.to_string()));
    decoded_raster(width, height, output, alpha, operation)
}

pub(crate) fn decoded_raster(width: i32, height: i32, output: Vec<u8>, alpha: bool, operation: &str) -> RasterSurface {
    if alpha {
        rgba_raster(width, height, output, AlphaType::Unpremul, operation)
    } else {
        let rgba = output.chunks_exact(3).flat_map(|pixel| [pixel[0], pixel[1], pixel[2], 255]).collect();
        rgba_raster(width, height, rgba, AlphaType::Opaque, operation)
    }
}

pub(crate) fn encode(image: RasterSurface, operation: &str) -> Vec<u8> {
    let (width, height, rgba) = read_rgba(image, operation);
    let mut output = Vec::new();
    WebPEncoder::new(&mut output).encode(&rgba, width as u32, height as u32, ColorType::Rgba8)
        .unwrap_or_else(|error| failure(operation, &error.to_string()));
    output
}

pub(crate) fn decode_webp(bytes: Bytes) -> RasterSurface { decode(&bytes.borrow(), "decodeWebp") }
pub(crate) fn load_webp(path: Rc<str>) -> RasterSurface { decode(read_file(&path, "loadWebp").as_bytes(), "loadWebp") }
pub(crate) fn encode_webp(image: RasterSurface) -> Bytes { Rc::new(RefCell::new(encode(image, "encodeWebp"))) }
pub(crate) fn save_webp(image: RasterSurface, path: Rc<str>) -> bool {
    fs::write(path.as_ref(), encode(image, "saveWebp")).is_ok()
}
