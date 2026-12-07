use crate::jayess_bitmap_font::{FontFace, FontHandle, TextFont};
use crate::jayess_canvas_drawing::fill;
use crate::jayess_font_registry::default_font;
use crate::jayess_skia_raster::RasterSurface;
use skia_safe::{Canvas, Paint, Rect};
use std::rc::Rc;

pub(crate) type Color = (f64, f64, f64, f64);

pub(crate) fn draw(
    surface: RasterSurface,
    font: Option<FontHandle>,
    text: Rc<str>,
    x: f64,
    y: f64,
    color: Color,
) -> RasterSurface {
    let font = font.unwrap_or_else(default_font);
    draw_lines(surface, &font, &text, y, |_| x, None, color)
}

pub(crate) fn draw_lines(
    surface: RasterSurface,
    font: &TextFont,
    text: &str,
    y: f64,
    left: impl Fn(&str) -> f64,
    clip: Option<Rect>,
    color: Color,
) -> RasterSurface {
    surface.borrow_mut().draw(|canvas| {
        if let Some(clip) = clip {
            canvas.clip_rect(clip, None, false);
        }
        fill(
            canvas,
            color,
            matches!(font.face, FontFace::Vector(_)),
            |canvas, paint| {
                for (row, line) in text.split('\n').enumerate() {
                    let top = y + row as f64 * font.metrics.4;
                    draw_line(canvas, paint, font, line, left(line), top);
                }
            },
        );
    });
    surface
}

pub(crate) fn draw_line(canvas: &Canvas, paint: &Paint, font: &TextFont, line: &str, x: f64, y: f64) {
    if let FontFace::Vector(face) = &font.face {
        canvas.draw_str(line, (x as f32, (y + font.metrics.3) as f32), face, paint);
        return;
    }
    for (column, ch) in line.chars().enumerate() {
        let Some(rows) = font.glyph(ch) else {
            continue;
        };
        let left = x + column as f64 * font.metrics.2;
        for (dy, bits) in rows.iter().enumerate() {
            for (dx, bit) in bits.bytes().enumerate() {
                if bit == b'1' {
                    canvas.draw_rect(
                        Rect::from_xywh(
                            (left + dx as f64) as f32,
                            (y + dy as f64) as f32,
                            1.0,
                            1.0,
                        ),
                        paint,
                    );
                }
            }
        }
    }
}
