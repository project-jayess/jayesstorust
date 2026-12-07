use crate::jayess_bitmap_font::{FontFace, FontHandle};
use crate::jayess_bitmap_font_draw::draw_line;
use crate::jayess_font_registry::{default_font, lookup};
use crate::jayess_system_font::discover;
use skia_safe::{canvas::AutoCanvasRestore, Canvas, Font, Paint};
use std::rc::Rc;

pub(crate) enum SceneFont {
    Host(Font),
    Registered { font: FontHandle, scale: f32 },
}

impl PartialEq for SceneFont {
    fn eq(&self, other: &Self) -> bool {
        match (self, other) {
            (Self::Host(left), Self::Host(right)) => left == right,
            (
                Self::Registered {
                    font: left,
                    scale: a,
                },
                Self::Registered {
                    font: right,
                    scale: b,
                },
            ) => Rc::ptr_eq(left, right) && a == b,
            _ => false,
        }
    }
}

impl SceneFont {
    pub(crate) fn select(family: Option<&str>, size: Option<f32>) -> Self {
        if let Some(font) = family.and_then(lookup) {
            return Self::registered(font, size);
        }
        let host_family = family.filter(|name| *name != "default").unwrap_or("");
        if let Some(face) = discover(host_family) {
            return Self::Host(Font::new(face, size.unwrap_or(16.0)));
        }
        Self::registered(default_font(), size)
    }

    fn registered(font: FontHandle, size: Option<f32>) -> Self {
        let natural = match &font.face {
            FontFace::Bitmap(_) => font.metrics.1 as f32,
            FontFace::Vector(face) => face.size(),
        };
        let scale = size.map_or(1.0, |size| size / natural);
        Self::Registered { font, scale }
    }

    pub(crate) fn width(&self, line: &str) -> f32 {
        match self {
            Self::Host(font) => font.measure_str(line, None).0,
            Self::Registered { font, scale } => font.line_width(line) as f32 * scale,
        }
    }

    pub(crate) fn layout(&self) -> (f32, f32) {
        match self {
            Self::Host(font) => {
                let (advance, metrics) = font.metrics();
                (metrics.descent - metrics.ascent, advance)
            }
            Self::Registered { font, scale } => {
                (font.metrics.1 as f32 * scale, font.metrics.4 as f32 * scale)
            }
        }
    }

    pub(crate) fn draw(&self, canvas: &Canvas, paint: &Paint, line: &str, x: f32, y: f32) {
        match self {
            Self::Host(font) => {
                canvas.draw_str(line, (x, y - font.metrics().1.ascent), font, paint);
            }
            Self::Registered { font, scale } => {
                let _restore = AutoCanvasRestore::guard(canvas, true);
                canvas.translate((x, y));
                canvas.scale((*scale, *scale));
                draw_line(canvas, paint, font, line, 0.0, 0.0);
            }
        }
    }
}
