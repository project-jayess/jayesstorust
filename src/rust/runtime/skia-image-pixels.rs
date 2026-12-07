use crate::jayess_skia_raster::{create_canvas, replace_rect, RasterSurface};
use skia_safe::{AlphaType, ColorType, ImageInfo};
use std::{cell::RefCell, rc::Rc};

type Color = (f64, f64, f64, f64);
type Record<T> = Rc<RefCell<T>>;

pub(crate) fn metadata(image: RasterSurface) -> Record<(f64, f64)> {
    let image = image.borrow();
    Rc::new(RefCell::new((image.width().into(), image.height().into())))
}

fn pixel_position(image: &RasterSurface, x: f64, y: f64) -> Option<(i32, i32)> {
    let image = image.borrow();
    if x >= 0.0 && y >= 0.0 && x < f64::from(image.width()) && y < f64::from(image.height())
        && x.fract() == 0.0 && y.fract() == 0.0 {
        Some((x as i32, y as i32))
    } else {
        None
    }
}

pub(crate) fn get_pixel(image: RasterSurface, x: f64, y: f64) -> Option<Record<Color>> {
    let position = pixel_position(&image, x, y)?;
    let info = ImageInfo::new((1, 1), ColorType::RGBA8888, AlphaType::Unpremul, None);
    let mut rgba = [0_u8; 4];
    image.borrow_mut().read_pixels(&info, &mut rgba, 4, position).then(|| {
        let [red, green, blue, alpha] = rgba.map(f64::from);
        Rc::new(RefCell::new((red, green, blue, alpha / 255.0)))
    })
}

pub(crate) fn set_pixel(image: RasterSurface, x: f64, y: f64, color: Color) -> RasterSurface {
    let Some((x, y)) = pixel_position(&image, x, y) else {
        std::panic::resume_unwind(Box::new(("jayess:throw", "image.setPixel: pixel coordinates outside image".to_string())));
    };
    replace_rect(image, x.into(), y.into(), 1.0, 1.0, color)
}

pub(crate) fn copy_image(image: RasterSurface) -> RasterSurface {
    let mut image = image.borrow_mut();
    let duplicate = create_canvas(image.width().into(), image.height().into());
    let snapshot = image.image_snapshot();
    duplicate.borrow_mut().canvas().draw_image(&snapshot, (0.0, 0.0), None);
    duplicate
}
