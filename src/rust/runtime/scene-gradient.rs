use crate::jayess_scene_geometry::parse_color;
use crate::jayess_xml_tree::Element;
use skia_safe::{
    gradient::{shaders, Colors, Gradient as Specification, Interpolation},
    Color4f, Rect, Shader, TileMode,
};
use std::rc::Rc;

#[derive(Clone, PartialEq)]
pub(crate) struct Gradient {
    direction: Direction,
    colors: Rc<[Color4f]>,
}

#[derive(Clone, Copy, PartialEq)]
enum Direction {
    Horizontal,
    Vertical,
    Sweep,
}

pub(crate) fn parse(element: &Element) -> Result<Option<Gradient>, String> {
    let Some(definition) = element.attributes.get("fill-gradient") else {
        return Ok(None);
    };
    let mut parts = definition.split(';').map(str::trim);
    let direction = match parts.next() {
        Some("horizontal") => Direction::Horizontal,
        Some("vertical") => Direction::Vertical,
        Some("sweep") => Direction::Sweep,
        _ => {
            return Err(
                "'fill-gradient' requires a horizontal, vertical, or sweep direction".into(),
            )
        }
    };
    let colors = parts
        .map(|value| parse_color(value).map(Color4f::from))
        .collect::<Option<Vec<_>>>()
        .filter(|colors| colors.len() >= 2)
        .ok_or("'fill-gradient' needs at least two supported colors")?;
    Ok(Some(Gradient {
        direction,
        colors: colors.into(),
    }))
}

impl Gradient {
    pub(crate) fn shader(&self, bounds: Rect) -> Option<Shader> {
        let colors = Colors::new_evenly_spaced(&self.colors, TileMode::Clamp, None);
        let gradient = Specification::new(colors, Interpolation::default());
        match self.direction {
            Direction::Horizontal => shaders::linear_gradient(
                ((bounds.left, bounds.top), (bounds.right, bounds.top)),
                &gradient,
                None,
            ),
            Direction::Vertical => shaders::linear_gradient(
                ((bounds.left, bounds.top), (bounds.left, bounds.bottom)),
                &gradient,
                None,
            ),
            Direction::Sweep => {
                shaders::sweep_gradient(bounds.center(), (0.0, 360.0), &gradient, None)
            }
        }
    }
}
