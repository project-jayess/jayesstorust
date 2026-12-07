use crate::jayess_skia_image_data::read_rgba;
use crate::jayess_skia_raster::RasterSurface;
use std::{fs, rc::Rc};

pub(crate) fn save_bmp(image: RasterSurface, path: Rc<str>) -> bool {
    let (width, height, rgba) = read_rgba(image, "saveBmp");
    let row_bytes = width as usize * 3;
    let stride = (row_bytes + 3) & !3;
    let size = (stride * height as usize) as u32;
    let mut output = Vec::with_capacity(54 + size as usize);
    output.extend_from_slice(b"BM");
    output.extend((54 + size).to_le_bytes());
    output.extend([0; 4]);
    output.extend(54_u32.to_le_bytes());
    output.extend(40_u32.to_le_bytes());
    output.extend(width.to_le_bytes());
    output.extend(height.to_le_bytes());
    output.extend(1_u16.to_le_bytes());
    output.extend(24_u16.to_le_bytes());
    output.extend([0; 4]);
    output.extend(size.to_le_bytes());
    output.extend([0; 16]);
    for row in rgba.chunks_exact(width as usize * 4).rev() {
        for pixel in row.chunks_exact(4) {
            output.extend([pixel[2], pixel[1], pixel[0]]);
        }
        output.resize(output.len() + stride - row_bytes, 0);
    }
    fs::write(path.as_ref(), output).is_ok()
}
