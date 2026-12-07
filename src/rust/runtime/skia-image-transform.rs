use crate::jayess_skia_raster::{create_canvas, RasterSurface};
use skia_safe::{Canvas, FilterMode, Image, MipmapMode, Paint, Rect, SamplingOptions};

pub(crate) fn failure(operation: &str, detail: &str) -> ! {
    std::panic::resume_unwind(Box::new(("jayess:throw", format!("image.{operation}: {detail}"))))
}

pub(crate) fn whole(value: f64, operation: &str) -> i32 {
    if value.fract() != 0.0 || value < f64::from(i32::MIN) || value > f64::from(i32::MAX) {
        failure(operation, "expected whole coordinates or dimensions in range");
    }
    value as i32
}

fn size(width: f64, height: f64, operation: &str) -> (i32, i32) {
    let width = whole(width, operation);
    let height = whole(height, operation);
    if width < 1 || height < 1 {
        failure(operation, "dimensions must be positive");
    }
    (width, height)
}

fn transformed(
    width: i32,
    height: i32,
    draw: impl FnOnce(&Canvas),
) -> RasterSurface {
    let output = create_canvas(width.into(), height.into());
    draw(output.borrow_mut().canvas());
    output
}

pub(crate) fn crop(image: RasterSurface, x: f64, y: f64, width: f64, height: f64) -> RasterSurface {
    let operation = "crop";
    let x = whole(x, operation);
    let y = whole(y, operation);
    let (width, height) = size(width, height, operation);
    let source = image.borrow_mut().image_snapshot();
    if x < 0 || y < 0 || width > source.width().saturating_sub(x) || height > source.height().saturating_sub(y) {
        failure(operation, "crop rectangle is outside the image");
    }
    transformed(width, height, |canvas| {
        canvas.draw_image(&source, (-(x as f32), -(y as f32)), None);
    })
}

pub(crate) fn resize_nearest(image: RasterSurface, width: f64, height: f64) -> RasterSurface {
    let (width, height) = size(width, height, "resizeNearest");
    let source = image.borrow_mut().image_snapshot();
    transformed(width, height, |canvas| {
        canvas.draw_image_rect_with_sampling_options(
            &source, None, Rect::from_wh(width as f32, height as f32),
            SamplingOptions::new(FilterMode::Nearest, MipmapMode::None), &Paint::default(),
        );
    })
}

fn flip(source: Image, horizontal: bool) -> RasterSurface {
    let (width, height) = (source.width(), source.height());
    transformed(width, height, |canvas| {
        if horizontal {
            canvas.translate((width as f32, 0.0));
            canvas.scale((-1.0, 1.0));
        } else {
            canvas.translate((0.0, height as f32));
            canvas.scale((1.0, -1.0));
        }
        canvas.draw_image(&source, (0.0, 0.0), None);
    })
}

pub(crate) fn flip_horizontal(image: RasterSurface) -> RasterSurface {
    flip(image.borrow_mut().image_snapshot(), true)
}

pub(crate) fn flip_vertical(image: RasterSurface) -> RasterSurface {
    flip(image.borrow_mut().image_snapshot(), false)
}

pub(crate) fn rotate_90(image: RasterSurface) -> RasterSurface {
    let source = image.borrow_mut().image_snapshot();
    transformed(source.height(), source.width(), |canvas| {
        canvas.translate((source.height() as f32, 0.0));
        canvas.rotate(90.0, None);
        canvas.draw_image(&source, (0.0, 0.0), None);
    })
}

