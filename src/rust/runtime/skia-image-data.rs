use crate::jayess_skia_image_transform::failure;
use crate::jayess_skia_raster::{create_canvas, RasterSurface};
use skia_safe::{AlphaType, ColorType, Data, ImageInfo, Pixmap};
use std::{cell::RefCell, fs, rc::Rc};

pub(crate) type Bytes = Rc<RefCell<Vec<u8>>>;
pub(crate) type Metadata = Rc<RefCell<(f64, f64, Rc<str>)>>;

pub(crate) fn pixel_count(width: i32, height: i32, operation: &str) -> usize {
    let pixels = i64::from(width) * i64::from(height);
    if width <= 0 || height <= 0 || pixels > 16_777_216 {
        failure(operation, "image dimensions exceed the raster pixel limit");
    }
    pixels as usize
}

pub(crate) fn read_file(path: &str, operation: &str) -> Data {
    let metadata = fs::metadata(path).unwrap_or_else(|error| failure(operation, &error.to_string()));
    if !metadata.is_file() { failure(operation, "expected a regular image file"); }
    let bytes = fs::read(path).unwrap_or_else(|error| failure(operation, &error.to_string()));
    Data::new_copy(&bytes)
}

pub(crate) fn read_rgba(image: RasterSurface, operation: &str) -> (i32, i32, Vec<u8>) {
    let mut image = image.borrow_mut();
    let (width, height) = (image.width(), image.height());
    let pixels = pixel_count(width, height, operation);
    let info = ImageInfo::new((width, height), ColorType::RGBA8888, AlphaType::Unpremul, None);
    let mut rgba = vec![0; pixels * 4];
    if !image.read_pixels(&info, &mut rgba, width as usize * 4, (0, 0)) {
        failure(operation, "cannot read raster pixels");
    }
    (width, height, rgba)
}

pub(crate) fn opaque_raster(width: i32, height: i32, rgba: Vec<u8>, operation: &str) -> RasterSurface {
    rgba_raster(width, height, rgba, AlphaType::Opaque, operation)
}

pub(crate) fn rgba_raster(width: i32, height: i32, mut rgba: Vec<u8>, alpha: AlphaType, operation: &str) -> RasterSurface {
    let image = create_canvas(width.into(), height.into());
    let info = ImageInfo::new((width, height), ColorType::RGBA8888, alpha, None);
    let pixels = Pixmap::new(&info, &mut rgba, width as usize * 4)
        .unwrap_or_else(|| failure(operation, "cannot address decoded pixels"));
    image.borrow_mut().write_pixels_from_pixmap(&pixels, (0, 0));
    image
}
