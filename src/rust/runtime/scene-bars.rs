use crate::jayess_scene_viewport::{Offset, Viewport};
use skia_safe::{Canvas, Color, Paint};

pub(crate) fn paint(canvas: &Canvas, viewport: &Viewport, offset: Offset) {
    let mut paint = Paint::default();
    for axis in 0..2 {
        if let Some(bar) = viewport.bar(axis, offset) {
            canvas.draw_rect(
                bar.track,
                paint.set_color(Color::from_argb(196, 232, 236, 241)),
            );
            canvas.draw_rect(bar.thumb, paint.set_color(Color::from_rgb(111, 126, 144)));
        }
    }
}
