use crate::jayess_skia_image_data::{opaque_raster, pixel_count, read_file, read_rgba, Bytes, Metadata};
use crate::jayess_skia_image_transform::failure;
use crate::jayess_skia_raster::RasterSurface;
use std::{cell::RefCell, fmt::Write, fs, rc::Rc};

#[derive(Clone, Copy, PartialEq)]
pub(crate) enum Format { Ppm, Pgm }

impl Format {
    fn magic(self) -> &'static str { if self == Self::Ppm { "P3" } else { "P2" } }
    fn name(self) -> &'static str { if self == Self::Ppm { "ppm" } else { "pgm" } }
}

pub(crate) fn detect(bytes: &[u8]) -> Option<Format> {
    let magic = bytes.split(|byte| *byte == b'\n').flat_map(|line| {
        line.split(|byte| *byte == b'#').next().unwrap_or_default()
            .split(|byte| byte.is_ascii_whitespace())
    }).find(|part| !part.is_empty());
    match magic {
        Some(b"P3") => Some(Format::Ppm),
        Some(b"P2") => Some(Format::Pgm),
        _ => None,
    }
}

fn tokens<'a>(bytes: &'a [u8], operation: &str) -> impl Iterator<Item = &'a str> {
    let text = std::str::from_utf8(bytes).unwrap_or_else(|_| failure(operation, "expected ASCII Netpbm data"));
    text.lines().flat_map(|line| line.split('#').next().unwrap_or_default().split_ascii_whitespace())
}

fn number<T: std::str::FromStr>(tokens: &mut impl Iterator<Item = impl AsRef<str>>, operation: &str) -> T {
    tokens.next().and_then(|token| token.as_ref().parse().ok())
        .unwrap_or_else(|| failure(operation, "missing or invalid numeric sample"))
}

fn header<'a>(bytes: &'a [u8], format: Format, operation: &str) -> (i32, i32, usize, impl Iterator<Item = &'a str>) {
    let mut tokens = tokens(bytes, operation);
    if tokens.next() != Some(format.magic()) { failure(operation, "image data does not match the requested format"); }
    let (width, height) = (number(&mut tokens, operation), number(&mut tokens, operation));
    let pixels = pixel_count(width, height, operation);
    if number::<u16>(&mut tokens, operation) != 255 { failure(operation, "expected a maximum sample of 255"); }
    (width, height, pixels, tokens)
}

pub(crate) fn metadata(bytes: &[u8], format: Format, operation: &str) -> Metadata {
    let (width, height, _, _) = header(bytes, format, operation);
    Rc::new(RefCell::new((width.into(), height.into(), Rc::from(format.name()))))
}

pub(crate) fn decode(bytes: &[u8], format: Format, operation: &str) -> RasterSurface {
    let (width, height, pixels, mut tokens) = header(bytes, format, operation);
    let mut rgba = Vec::new();
    for _ in 0..pixels {
        let red = number(&mut tokens, operation);
        let (green, blue) = if format == Format::Ppm {
            (number(&mut tokens, operation), number(&mut tokens, operation))
        } else { (red, red) };
        rgba.extend([red, green, blue, 255_u8]);
    }
    if tokens.next().is_some() { failure(operation, "extra data after the final pixel"); }
    opaque_raster(width, height, rgba, operation)
}

fn encode(image: RasterSurface, format: Format, operation: &str) -> Vec<u8> {
    let (width, height, rgba) = read_rgba(image, operation);
    let stride = width as usize * 4;
    let mut text = format!("{}\n{width} {height}\n255\n", format.magic());
    for row in rgba.chunks_exact(stride) {
        for (index, color) in row.chunks_exact(4).enumerate() {
            if index > 0 { text.push(' '); }
            if format == Format::Ppm {
                write!(text, "{} {} {}", color[0], color[1], color[2]).unwrap();
            } else {
                let gray = (299 * u32::from(color[0]) + 587 * u32::from(color[1]) + 114 * u32::from(color[2]) + 500) / 1000;
                write!(text, "{gray}").unwrap();
            }
        }
        text.push('\n');
    }
    text.into_bytes()
}

macro_rules! operations {
    ($format:expr, $decode:ident, $encode:ident, $load:ident, $save:ident,
        $decode_name:literal, $encode_name:literal, $load_name:literal, $save_name:literal) => {
        pub(crate) fn $decode(bytes: Bytes) -> RasterSurface { decode(&bytes.borrow(), $format, $decode_name) }
        pub(crate) fn $encode(image: RasterSurface) -> Bytes {
            Rc::new(RefCell::new(encode(image, $format, $encode_name)))
        }
        pub(crate) fn $load(path: Rc<str>) -> RasterSurface {
            decode(read_file(&path, $load_name).as_bytes(), $format, $load_name)
        }
        pub(crate) fn $save(image: RasterSurface, path: Rc<str>) -> bool {
            fs::write(path.as_ref(), encode(image, $format, $save_name)).is_ok()
        }
    };
}

operations!(Format::Ppm, decode_ppm, encode_ppm, load_ppm, save_ppm, "decodePpm", "encodePpm", "loadPpm", "savePpm");
operations!(Format::Pgm, decode_pgm, encode_pgm, load_pgm, save_pgm, "decodePgm", "encodePgm", "loadPgm", "savePgm");
