use skia_safe::Font;
use std::{collections::BTreeMap, rc::Rc};

pub(crate) type Metrics = (f64, f64, f64, f64, f64);
pub(crate) type FontHandle = Rc<TextFont>;

#[derive(Clone)]
pub(crate) struct TextFont {
    pub(crate) name: Rc<str>,
    pub(crate) metrics: Metrics,
    pub(crate) face: FontFace,
}

#[derive(Clone)]
pub(crate) enum FontFace {
    Bitmap(BTreeMap<char, Vec<Rc<str>>>),
    Vector(Font),
}

impl TextFont {
    pub(crate) fn line_width(&self, line: &str) -> f64 {
        match &self.face {
            FontFace::Bitmap(_) => line.chars().count() as f64 * self.metrics.2,
            FontFace::Vector(font) => f64::from(font.measure_str(line, None).0),
        }
    }

    pub(crate) fn glyph(&self, ch: char) -> Option<&[Rc<str>]> {
        let FontFace::Bitmap(glyphs) = &self.face else {
            return None;
        };
        glyphs
            .get(&ch)
            .or_else(|| glyphs.get(&'?'))
            .map(Vec::as_slice)
    }

    pub(crate) fn has_glyph(&self, ch: char) -> bool {
        match &self.face {
            FontFace::Bitmap(glyphs) => glyphs.contains_key(&ch),
            FontFace::Vector(font) => font.unichar_to_glyph(ch as i32) != 0,
        }
    }
}

fn invalid(reason: &str) -> ! {
    std::panic::resume_unwind(Box::new((
        "jayess:throw",
        format!("font.createFont: {reason}"),
    )))
}

pub(crate) fn create(
    name: Rc<str>,
    entries: Vec<(&str, Vec<Rc<str>>)>,
    metrics: Metrics,
) -> FontHandle {
    try_create(name, entries, metrics).unwrap_or_else(|reason| invalid(reason))
}

pub(crate) fn try_create(
    name: Rc<str>,
    entries: Vec<(&str, Vec<Rc<str>>)>,
    metrics: Metrics,
) -> Result<FontHandle, &'static str> {
    let (width, height, advance, baseline, line_height) = metrics;
    if name.is_empty()
        || [width, height, advance, line_height]
            .iter()
            .any(|n| !(1.0..=i32::MAX as f64).contains(n) || n.fract() != 0.0)
        || baseline.fract() != 0.0
        || !(0.0..=height).contains(&baseline)
    {
        return Err("expected a name and valid whole-pixel metrics");
    }
    let mut glyphs = BTreeMap::new();
    for (name, rows) in entries {
        let mut chars = name.chars();
        let Some(ch) = chars.next() else {
            return Err("expected a one-character glyph key");
        };
        if chars.next().is_some() || ch == '\n' {
            return Err("expected a one-character glyph key");
        }
        if rows.len() != height as usize
            || rows.iter().any(|row| {
                row.len() != width as usize || !row.bytes().all(|bit| matches!(bit, b'0' | b'1'))
            })
        {
            return Err("glyph rows must match the declared size and contain only 0 or 1");
        }
        glyphs.insert(ch, rows);
    }
    Ok(Rc::new(TextFont {
        name,
        metrics,
        face: FontFace::Bitmap(glyphs),
    }))
}
