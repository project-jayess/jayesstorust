use crate::jayess_xml_tree::Element;
use skia_safe::Color;

pub(crate) fn dimensions(element: &Element, default: Option<f32>) -> Result<(f32, f32), String> {
    let measure = |name, alias| {
        let attribute = if element.attributes.contains_key(alias) {
            alias
        } else {
            name
        };
        number(element, attribute, default)
    };
    Ok((measure("width", "w")?, measure("height", "h")?))
}

pub(crate) fn attrs(element: &Element, allowed: &[&str]) -> Result<(), String> {
    if !allowed.contains(&"text") && !element.text.trim().is_empty() {
        return Err(format!("text content in <{}> is unsupported", element.name));
    }
    for name in element.attributes.keys() {
        if matches!(name.as_str(), "disabled" | "focusable") {
            flag(element, name, false)?;
        } else if name == "pointer-events" {
            let value = element.attributes[name].as_str();
            if !matches!(value, "auto" | "none" | "bounding-box") {
                return Err("'pointer-events' requires auto, none, or bounding-box".into());
            }
        } else if name != "focus-owner" && !allowed.contains(&name.as_str()) {
            return Err(format!(
                "unsupported '{}' attribute on <{}>",
                name, element.name
            ));
        }
    }
    Ok(())
}

pub(crate) fn number(element: &Element, name: &str, default: Option<f32>) -> Result<f32, String> {
    if let Some(text) = element.attributes.get(name) {
        return text
            .parse::<f32>()
            .ok()
            .filter(|value| value.is_finite())
            .ok_or_else(|| format!("'{}' requires a finite number on <{}>", name, element.name));
    }
    default.ok_or_else(|| format!("missing '{}' on <{}>", name, element.name))
}

pub(crate) fn flag(element: &Element, name: &str, default: bool) -> Result<bool, String> {
    match element.attributes.get(name).map(String::as_str) {
        None => Ok(default),
        Some("true") => Ok(true),
        Some("false") => Ok(false),
        _ => Err(format!(
            "'{}' requires true or false on <{}>",
            name, element.name
        )),
    }
}

pub(crate) fn color(element: &Element, name: &str, default: Color) -> Result<Color, String> {
    let Some(value) = element.attributes.get(name) else {
        return Ok(default);
    };
    parse_color(value).ok_or_else(|| {
        format!(
            "'{}' requires #rgb, #rrggbb, rgb(), or rgba() on <{}>",
            name, element.name
        )
    })
}

pub(crate) fn parse_color(text: &str) -> Option<Color> {
    let text = text.trim();
    if let Some(fields) = text
        .strip_prefix("rgba(")
        .or_else(|| text.strip_prefix("rgb("))
    {
        let mut fields = fields.strip_suffix(')')?.split(',').map(str::trim);
        let red = fields.next()?.parse::<u8>().ok()?;
        let green = fields.next()?.parse::<u8>().ok()?;
        let blue = fields.next()?.parse::<u8>().ok()?;
        let alpha = if text.starts_with("rgba(") {
            let alpha = fields.next()?.parse::<f32>().ok()?;
            if !(0.0..=1.0).contains(&alpha) {
                return None;
            }
            (alpha * 255.0).round() as u8
        } else {
            255
        };
        return fields
            .next()
            .is_none()
            .then(|| Color::from_argb(alpha, red, green, blue));
    }
    text.strip_prefix('#')
        .filter(|hex| hex.bytes().all(|b| b.is_ascii_hexdigit()))
        .and_then(|hex| match hex.len() {
            3 => u16::from_str_radix(hex, 16).ok().map(|packed| {
                let nibble = |shift: u32| (((packed >> shift) & 0x0f_u16) * 17) as u8;
                Color::from_rgb(nibble(8), nibble(4), nibble(0))
            }),
            6 => u32::from_str_radix(hex, 16).ok().map(|packed| {
                Color::from_rgb((packed >> 16) as u8, (packed >> 8) as u8, packed as u8)
            }),
            _ => None,
        })
}
