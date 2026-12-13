use crate::jayess_scene_geometry::{color, number};
use crate::jayess_scene_gradient::{self, Gradient};
use crate::jayess_xml_tree::Element;
use skia_safe::{Color, Vector};

#[derive(PartialEq, Clone)]
pub(crate) struct Style {
    pub(crate) fill: Color,
    pub(crate) outline: Color,
    pub(crate) thickness: f32,
    pub(crate) gradient: Option<Gradient>,
}

pub(crate) fn style(element: &Element) -> Result<Style, String> {
    let gradient = jayess_scene_gradient::parse(element)?;
    let default_fill = if gradient.is_some() {
        Color::WHITE
    } else if element.name == "pixel" {
        Color::BLACK
    } else {
        Color::TRANSPARENT
    };
    let opacity = fraction(element, "opacity")?;
    let outline_opacity = fraction(element, "outline-opacity")?;
    let fill = color(element, "fill", default_fill)?;
    let outline = color(element, "outline", Color::TRANSPARENT)?;
    let thickness = number(element, "outline-thickness", Some(1.0))?;
    if thickness < 0.0 {
        return Err("'outline-thickness' must be nonnegative".into());
    }
    Ok(Style {
        fill: faded(fill, opacity),
        outline: faded(outline, opacity * outline_opacity),
        thickness,
        gradient,
    })
}

fn fraction(element: &Element, name: &str) -> Result<f32, String> {
    let value = number(element, name, Some(1.0))?;
    if (0.0..=1.0).contains(&value) {
        Ok(value)
    } else {
        Err(format!("'{name}' must be between zero and one"))
    }
}

fn faded(color: Color, factor: f32) -> Color {
    color.with_a((f32::from(color.a()) * factor).round() as u8)
}

pub(crate) fn corner_radii(element: &Element) -> Result<Option<[Vector; 4]>, String> {
    let Some(text) = element.attributes.get("corners") else {
        return Ok(None);
    };
    let invalid = || "'corners' requires one to four finite nonnegative radii".to_owned();
    let mut radii = [0.0; 4];
    let mut count = 0;
    for text in text.split_whitespace() {
        let radius = text
            .parse::<f32>()
            .ok()
            .filter(|n| n.is_finite() && *n >= 0.0)
            .ok_or_else(invalid)?;
        *radii.get_mut(count).ok_or_else(invalid)? = radius;
        count += 1;
    }
    let [a, b, c, d] = radii;
    let normalized = match count {
        1 => [a, a, a, a],
        2 => [a, b, a, b],
        3 => [a, b, c, b],
        4 => [a, b, c, d],
        _ => return Err(invalid()),
    };
    Ok(normalized
        .iter()
        .any(|r| *r > 0.0)
        .then(|| normalized.map(|r| Vector::new(r, r))))
}
