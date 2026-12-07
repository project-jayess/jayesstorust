use crate::jayess_bitmap_font::FontHandle;
use crate::jayess_bitmap_font_align;
use crate::jayess_bitmap_font_draw::{self, Color};
use crate::jayess_bitmap_font_metrics;
use crate::jayess_canvas_text_layout::{self, validate_bounds, Bounds, BoxMetrics};
use crate::jayess_font_registry;
use crate::jayess_skia_raster::RasterSurface;
use std::{cell::RefCell, rc::Rc};

type Record<T> = Rc<RefCell<T>>;
type FontOptions = (Option<FontHandle>, Rc<str>);
type TextOptions = (Option<FontHandle>, Rc<str>, Option<Record<Color>>);
type BoxOptions = (
    Option<FontHandle>,
    Rc<str>,
    Option<Record<Color>>,
    Rc<str>,
    Rc<str>,
);

fn select(font: Option<FontHandle>, family: Rc<str>) -> FontHandle {
    font.unwrap_or_else(|| jayess_font_registry::get(family))
}

fn text_color(color: Option<Record<Color>>) -> Color {
    color.map_or((0.0, 0.0, 0.0, 1.0), |color| *color.borrow())
}

pub(crate) fn measure_default(surface: RasterSurface, text: Rc<str>) -> Record<(f64, f64)> {
    measure(surface, text, (None, "".into()))
}

pub(crate) fn measure(
    _: RasterSurface,
    text: Rc<str>,
    (font, family): FontOptions,
) -> Record<(f64, f64)> {
    jayess_bitmap_font_metrics::measure(Some(select(font, family)), text)
}

pub(crate) fn text_default(
    surface: RasterSurface,
    content: Rc<str>,
    x: f64,
    y: f64,
) -> RasterSurface {
    text(surface, content, x, y, (None, "".into(), None))
}

pub(crate) fn text(
    surface: RasterSurface,
    content: Rc<str>,
    x: f64,
    y: f64,
    (font, family, color): TextOptions,
) -> RasterSurface {
    jayess_bitmap_font_draw::draw(
        surface,
        Some(select(font, family)),
        content,
        x,
        y,
        text_color(color),
    )
}

pub(crate) fn draw_box_default(
    surface: RasterSurface,
    content: Rc<str>,
    bounds: Bounds,
) -> RasterSurface {
    draw_box(
        surface,
        content,
        bounds,
        (None, "".into(), None, "left".into(), "top".into()),
    )
}

pub(crate) fn draw_box(
    surface: RasterSurface,
    content: Rc<str>,
    bounds: Bounds,
    (font, family, color, horizontal, vertical): BoxOptions,
) -> RasterSurface {
    validate_bounds(bounds, "canvas.drawTextBox");
    let font = select(font, family);
    let wrapped = jayess_canvas_text_layout::wrap(&font, &content, bounds.2).join("\n");
    jayess_bitmap_font_align::draw(
        surface,
        Some(font),
        wrapped.into(),
        bounds,
        text_color(color),
        (horizontal, vertical),
    )
}

pub(crate) fn measure_box_default(
    surface: RasterSurface,
    text: Rc<str>,
    bounds: Bounds,
) -> BoxMetrics {
    measure_box(surface, text, bounds, (None, "".into()))
}

pub(crate) fn measure_box(
    _: RasterSurface,
    text: Rc<str>,
    bounds: Bounds,
    (font, family): FontOptions,
) -> BoxMetrics {
    validate_bounds(bounds, "canvas.measureTextBox");
    jayess_canvas_text_layout::measure(&select(font, family), &text, bounds.2)
}
