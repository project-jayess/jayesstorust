use crate::jayess_bitmap_font::{FontFace, FontHandle, Metrics};
use crate::jayess_font_registry::default_font;
use std::{cell::RefCell, rc::Rc};

type Record<T> = Rc<RefCell<T>>;
type GlyphMetrics = (f64, f64, f64, bool);

pub(crate) fn metrics(font: Option<FontHandle>) -> Record<Metrics> {
    Rc::new(RefCell::new(font.unwrap_or_else(default_font).metrics))
}

pub(crate) fn line_height(font: Option<FontHandle>) -> f64 {
    font.unwrap_or_else(default_font).metrics.4
}

pub(crate) fn measure(font: Option<FontHandle>, text: Rc<str>) -> Record<(f64, f64)> {
    let font = font.unwrap_or_else(default_font);
    let (mut widest, mut lines) = (0.0_f64, 0);
    for line in text.split('\n') {
        widest = widest.max(font.line_width(line));
        lines += 1;
    }
    Rc::new(RefCell::new((widest, lines as f64 * font.metrics.4)))
}

pub(crate) fn measure_glyph(font: Option<FontHandle>, text: Rc<str>) -> Record<GlyphMetrics> {
    Rc::new(RefCell::new(glyph_metrics(font, &text, "measureGlyph")))
}

pub(crate) fn char_width(font: Option<FontHandle>, text: Rc<str>) -> f64 {
    glyph_metrics(font, &text, "charWidth").0
}

fn glyph_metrics(font: Option<FontHandle>, text: &str, operation: &str) -> GlyphMetrics {
    let mut chars = text.chars();
    let ch = match (chars.next(), chars.next()) {
        (Some(ch), None) => ch,
        _ => std::panic::resume_unwind(Box::new((
            "jayess:throw",
            format!("font.{operation}: expected exactly one Unicode character"),
        ))),
    };
    let font = font.unwrap_or_else(default_font);
    let (width, height, advance, _, line_height) = font.metrics;
    if ch == '\n' {
        return (0.0, line_height, 0.0, false);
    }
    let missing = !font.has_glyph(ch);
    if let FontFace::Vector(face) = &font.face {
        let mut encoded = [0; 4];
        let (advance, bounds) = face.measure_str(ch.encode_utf8(&mut encoded), None);
        return (
            bounds.width().into(),
            bounds.height().into(),
            advance.into(),
            missing,
        );
    }
    if font.glyph(ch).is_some() {
        (width, height, advance, missing)
    } else {
        (0.0, 0.0, advance, missing)
    }
}
