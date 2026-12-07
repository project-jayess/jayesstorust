use crate::jayess_bitmap_font::{try_create, FontHandle};
use crate::jayess_font_registry::register;
use crate::jayess_vector_font_file::decode;
use crate::{_jayess_read_json, JayessJson};
use std::rc::Rc;

pub(crate) fn load(name: Rc<str>, path: Rc<str>) -> FontHandle {
    load_with_options(name, path, (16.0,))
}

pub(crate) fn load_with_options(name: Rc<str>, path: Rc<str>, (size,): (f64,)) -> FontHandle {
    let font = read(name, &path, size).unwrap_or_else(|error| {
        std::panic::resume_unwind(Box::new((
            "jayess:throw",
            format!("font.loadFont: {path}: {error}"),
        )))
    });
    register(font.clone());
    font
}

fn read(name: Rc<str>, path: &str, size: f64) -> Result<FontHandle, String> {
    let extension = std::path::Path::new(path)
        .extension()
        .and_then(|ext| ext.to_str());
    if extension
        .is_some_and(|ext| ext.eq_ignore_ascii_case("ttf") || ext.eq_ignore_ascii_case("otf"))
    {
        let bytes = std::fs::read(path).map_err(|error| error.to_string())?;
        return decode(name, &bytes, size);
    }
    let text = std::fs::read_to_string(path).map_err(|error| error.to_string())?;
    parse(name, &text)
}

pub(crate) fn packed((format, bytes): (&str, &[u8]), (name, size): (Rc<str>, f64)) -> FontHandle {
    let font = if format == "json" {
        std::str::from_utf8(bytes)
            .map_err(|error| error.to_string())
            .and_then(|text| parse(name, text))
    } else {
        decode(name, bytes, size)
    };
    font.unwrap_or_else(|error| {
        std::panic::resume_unwind(Box::new((
            "jayess:throw",
            format!("font.packFont: {error}"),
        )))
    })
}

fn parse(name: Rc<str>, text: &str) -> Result<FontHandle, String> {
    let text = text.strip_prefix('\u{feff}').unwrap_or(text);
    let root = _jayess_read_json(text, true)
        .map_err(|(message, offset)| format!("{message} at byte {}", offset + 1))?;
    let JayessJson::Object(fields) = root else {
        return Err("expected a font object".into());
    };
    let metric = |key: &str| match fields.get(key).map(Rc::as_ref) {
        Some(JayessJson::Number(value)) => Ok(*value),
        _ => Err(format!("expected numeric metric '{key}'")),
    };
    let metrics = (
        metric("charWidth")?,
        metric("charHeight")?,
        metric("advance")?,
        metric("baseline")?,
        metric("lineHeight")?,
    );
    let Some(JayessJson::Object(glyphs)) = fields.get("glyphs").map(Rc::as_ref) else {
        return Err("expected a glyphs object".into());
    };
    let entries = glyphs
        .iter()
        .map(|(key, glyph)| {
            let error = || format!("glyph '{key}' requires an array of row strings");
            let JayessJson::Array(rows) = glyph.as_ref() else {
                return Err(error());
            };
            let rows = rows
                .iter()
                .map(|row| match row.as_ref() {
                    JayessJson::Text(row) => Ok(row.clone()),
                    _ => Err(error()),
                })
                .collect::<Result<_, _>>()?;
            Ok((key.as_str(), rows))
        })
        .collect::<Result<_, String>>()?;
    try_create(name, entries, metrics).map_err(str::to_owned)
}
