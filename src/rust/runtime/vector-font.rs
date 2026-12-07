use crate::jayess_bitmap_font::{FontFace, FontHandle, TextFont};
use skia_safe::{Font, Typeface};
use std::rc::Rc;

pub(crate) fn pixel_size(size: f64) -> Result<f32, &'static str> {
    let size = size as f32;
    if size.is_finite() && size > 0.0 {
        Ok(size)
    } else {
        Err("vector font size must be finite and positive")
    }
}

pub(crate) fn from_typeface(name: Rc<str>, typeface: Typeface, size: f32) -> FontHandle {
    let font = Font::new(typeface, size);
    let (spacing, fields) = font.metrics();
    let height = fields.descent - fields.ascent;
    let metrics = (
        fields.max_char_width.into(),
        height.into(),
        fields.avg_char_width.into(),
        (-fields.ascent).into(),
        spacing.into(),
    );
    Rc::new(TextFont {
        name,
        metrics,
        face: FontFace::Vector(font),
    })
}
