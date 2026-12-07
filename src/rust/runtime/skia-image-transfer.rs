use crate::jayess_skia_image_transform::{failure, whole};
use crate::jayess_skia_raster::RasterSurface;
use skia_safe::{BlendMode, Paint, Rect};

fn paint(mode: BlendMode) -> Paint {
    let mut paint = Paint::default();
    paint.set_blend_mode(mode);
    paint
}

fn composite(target: RasterSurface, source: RasterSurface, x: f64, y: f64,
    mode: BlendMode, operation: &str,
) -> RasterSurface {
    let location = (whole(x, operation) as f32, whole(y, operation) as f32);
    let image = source.borrow_mut().image_snapshot();
    target.borrow_mut().canvas().draw_image(&image, location, Some(&paint(mode)));
    target
}

pub(crate) fn blit(target: RasterSurface, source: RasterSurface, x: f64, y: f64) -> RasterSurface {
    composite(target, source, x, y, BlendMode::Src, "blit")
}

pub(crate) fn transparent_blit(target: RasterSurface, source: RasterSurface, x: f64, y: f64) -> RasterSurface {
    composite(target, source, x, y, BlendMode::SrcOver, "transparentBlit")
}

pub(crate) fn copy_rect(image: RasterSurface, source_x: f64, source_y: f64,
    width: f64, height: f64, target_x: f64, target_y: f64,
) -> RasterSurface {
    let [x, y, width, height, target_x, target_y] = [source_x, source_y, width, height, target_x, target_y]
        .map(|value| i64::from(whole(value, "copyRect")));
    if width < 0 || height < 0 {
        failure("copyRect", "dimensions must be nonnegative");
    }
    let snapshot = image.borrow_mut().image_snapshot();
    let dx = target_x - x;
    let dy = target_y - y;
    let left = x.max(0).max(-dx);
    let top = y.max(0).max(-dy);
    let right = (x + width).min(snapshot.width().into()).min(i64::from(snapshot.width()) - dx);
    let bottom = (y + height).min(snapshot.height().into()).min(i64::from(snapshot.height()) - dy);
    if left < right && top < bottom {
        let mut target = image.borrow_mut();
        let canvas = target.canvas();
        let saved = canvas.save();
        canvas.clip_rect(Rect::from_xywh((left + dx) as f32, (top + dy) as f32,
            (right - left) as f32, (bottom - top) as f32), None, false);
        canvas.draw_image(&snapshot, (dx as f32, dy as f32), Some(&paint(BlendMode::Src)));
        canvas.restore_to_count(saved);
    }
    image
}
