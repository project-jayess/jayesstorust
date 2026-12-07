use crate::jayess_skia_image_data::{opaque_raster, pixel_count, read_file, read_rgba, Metadata};
use crate::jayess_skia_image_transform::failure;
use crate::jayess_skia_raster::RasterSurface;
use std::{cell::RefCell, fs, rc::Rc};

struct Header {
    width: i32,
    height: i32,
    offset: usize,
    top_first: bool,
    right_first: bool,
}

fn header(bytes: &[u8], operation: &str) -> Header {
    let Some(data) = bytes.get(..18) else { failure(operation, "truncated TGA header") };
    if data[1] != 0 || data[2] != 2 || data[16] != 24 || data[17] & 0xcf != 0 {
        failure(operation, "expected uncompressed 24-bit TGA without a color map");
    }
    let width = i32::from(u16::from_le_bytes([data[12], data[13]]));
    let height = i32::from(u16::from_le_bytes([data[14], data[15]]));
    pixel_count(width, height, operation);
    Header { width, height, offset: 18 + usize::from(data[0]), top_first: data[17] & 32 != 0, right_first: data[17] & 16 != 0 }
}

pub(crate) fn metadata(bytes: &[u8], operation: &str) -> Metadata {
    let header = header(bytes, operation);
    Rc::new(RefCell::new((header.width.into(), header.height.into(), Rc::from("tga"))))
}

pub(crate) fn decode(bytes: &[u8], operation: &str) -> RasterSurface {
    let header = header(bytes, operation);
    let width = header.width as usize;
    let height = header.height as usize;
    let pixels = bytes.get(header.offset..header.offset + width * height * 3)
        .unwrap_or_else(|| failure(operation, "truncated TGA pixel data"));
    let mut rgba = Vec::with_capacity(width * height * 4);
    for y in 0..height {
        let row = if header.top_first { y } else { height - 1 - y };
        for x in 0..width {
            let column = if header.right_first { width - 1 - x } else { x };
            let index = (row * width + column) * 3;
            rgba.extend([pixels[index + 2], pixels[index + 1], pixels[index], 255]);
        }
    }
    opaque_raster(header.width, header.height, rgba, operation)
}

pub(crate) fn load_tga(path: Rc<str>) -> RasterSurface {
    decode(read_file(&path, "loadTga").as_bytes(), "loadTga")
}

pub(crate) fn save_tga(image: RasterSurface, path: Rc<str>) -> bool {
    let (width, height, rgba) = read_rgba(image, "saveTga");
    let convert = |value| u16::try_from(value).unwrap_or_else(|_| failure("saveTga", "dimensions exceed the TGA header range"));
    let mut header = [0_u8; 18];
    header[2] = 2;
    header[12..14].copy_from_slice(&convert(width).to_le_bytes());
    header[14..16].copy_from_slice(&convert(height).to_le_bytes());
    header[16] = 24;
    header[17] = 32;
    let mut output = Vec::with_capacity(18 + rgba.len() / 4 * 3);
    output.extend(header);
    for pixel in rgba.chunks_exact(4) {
        output.extend([pixel[2], pixel[1], pixel[0]]);
    }
    fs::write(path.as_ref(), output).is_ok()
}
