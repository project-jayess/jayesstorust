use crate::jayess_bitmap_font::FontHandle;
use crate::jayess_bitmap_font_draw::{draw_lines, Color};
use crate::jayess_canvas_text_layout::{validate_bounds, Bounds};
use crate::jayess_font_registry::default_font;
use crate::jayess_skia_raster::RasterSurface;
use skia_safe::Rect;
use std::rc::Rc;

fn invalid(reason: &str) -> ! {
    std::panic::resume_unwind(Box::new((
        "jayess:throw",
        format!("font.drawTextAligned: {reason}"),
    )))
}

pub(crate) fn draw_default(
    surface: RasterSurface,
    font: Option<FontHandle>,
    text: Rc<str>,
    bounds: Bounds,
    color: Color,
) -> RasterSurface {
    draw(
        surface,
        font,
        text,
        bounds,
        color,
        ("left".into(), "top".into()),
    )
}

pub(crate) fn draw(
    surface: RasterSurface,
    font: Option<FontHandle>,
    text: Rc<str>,
    bounds: Bounds,
    color: Color,
    (align, vertical_align): (Rc<str>, Rc<str>),
) -> RasterSurface {
    let (x, y, width, height) = bounds;
    validate_bounds(bounds, "font.drawTextAligned");
    let horizontal = match align.as_ref() {
        "left" => 0.0,
        "center" => 0.5,
        "right" => 1.0,
        _ => invalid("align must be left, center, or right"),
    };
    let vertical = match vertical_align.as_ref() {
        "top" => 0.0,
        "middle" => 0.5,
        "bottom" => 1.0,
        _ => invalid("verticalAlign must be top, middle, or bottom"),
    };
    let font = font.unwrap_or_else(default_font);
    let block_height = text.split('\n').count() as f64 * font.metrics.4;
    let top = y + (height - block_height) * vertical;
    let left = |line: &str| x + (width - font.line_width(line)) * horizontal;
    let clip = Rect::from_ltrb(x as f32, y as f32, (x + width) as f32, (y + height) as f32);
    draw_lines(surface, &font, &text, top, left, Some(clip), color)
}
