use crate::jayess_bitmap_font::TextFont;
use std::{cell::RefCell, rc::Rc};

pub(crate) type Bounds = (f64, f64, f64, f64);
pub(crate) type BoxMetrics = Rc<RefCell<(f64, f64, Rc<Vec<Rc<str>>>, Rc<Vec<f64>>, f64)>>;

pub(crate) fn wrap<'a>(font: &TextFont, text: &'a str, width: f64) -> Vec<&'a str> {
    let mut lines = Vec::new();
    for paragraph in text.split('\n') {
        let mut start = 0;
        let mut advance = 0.0;
        for (index, ch) in paragraph.char_indices() {
            let glyph = font.line_width(ch.encode_utf8(&mut [0; 4]));
            if index > start && advance + glyph > width {
                lines.push(&paragraph[start..index]);
                start = index;
                advance = 0.0;
            }
            advance += glyph;
        }
        lines.push(&paragraph[start..]);
    }
    lines
}

pub(crate) fn measure(font: &TextFont, text: &str, width: f64) -> BoxMetrics {
    let lines = wrap(font, text, width);
    let widths: Vec<_> = lines.iter().map(|line| font.line_width(line)).collect();
    let widest = widths.iter().copied().fold(0.0_f64, f64::max);
    let line_height = font.metrics.4;
    Rc::new(RefCell::new((
        widest,
        lines.len() as f64 * line_height,
        Rc::new(lines.into_iter().map(Rc::from).collect()),
        Rc::new(widths),
        line_height,
    )))
}

pub(crate) fn validate_bounds((x, y, width, height): Bounds, operation: &str) {
    if width < 0.0
        || height < 0.0
        || [x, y, x + width, y + height]
            .iter()
            .any(|n| !(*n as f32).is_finite())
    {
        std::panic::resume_unwind(Box::new((
            "jayess:throw",
            format!("{operation}: expected finite bounds with nonnegative dimensions"),
        )));
    }
}
