use crate::jayess_scene_flex::FLEX_ATTRIBUTES;
use crate::jayess_scene_geometry::{attrs, color, number};
use crate::jayess_scene_shape::{Geometry, Shape};
use crate::jayess_scene_size::{box_size, Size, BOX_ATTRIBUTES};
use crate::jayess_scene_style::Style;
use crate::jayess_scene_text_font::SceneFont;
use crate::jayess_scene_text_lines::lines;
use crate::jayess_xml_tree::Element;
use skia_safe::{Canvas, Color, Paint, Rect};

#[derive(PartialEq)]
pub(crate) struct Text {
    content: String,
    font: SceneFont,
    padding: f32,
    horizontal: f32,
    vertical: f32,
    wrap: bool,
    color: Color,
}

pub(crate) const TEXT_ATTRIBUTES: &[&str] = &[
    "text",
    "font-color",
    "font-family",
    "font-size",
    "padding",
    "text-align-x",
    "text-align-y",
    "text-wrap",
];

pub(crate) fn normalize(
    element: &Element,
    x: f32,
    y: f32,
    basis: Size,
    allocated: Option<Size>,
) -> Result<Shape, String> {
    let mut allowed = vec!["x", "y", "xy", "id", "visible", "position", "fill"];
    allowed.extend_from_slice(TEXT_ATTRIBUTES);
    allowed.extend_from_slice(BOX_ATTRIBUTES);
    allowed.extend_from_slice(FLEX_ATTRIBUTES);
    attrs(element, &allowed)?;
    let (w, h) = match allocated {
        Some(size) => size,
        None => box_size(element, basis, None)?,
    };
    let bounds = Rect::from_xywh(x, y, w, h);
    if !bounds.is_finite() {
        return Err("text box bounds must be finite".into());
    }
    Ok(Shape {
        bounds,
        geometry: Geometry::Text(parse_text(element, false)?),
        style: Style {
            fill: Color::TRANSPARENT,
            outline: Color::TRANSPARENT,
            thickness: 0.0,
        },
        shadow: None,
        label: None,
    })
}

pub(crate) fn label(element: &Element) -> Result<Option<Text>, String> {
    if element.attributes.contains_key("text") || !element.text.trim().is_empty() {
        return parse_text(element, true).map(Some);
    }
    Ok(None)
}

fn parse_text(element: &Element, label: bool) -> Result<Text, String> {
    let size = number(element, "font-size", Some(16.0))?;
    let padding = number(element, "padding", Some(0.0))?;
    if size <= 0.0 || padding < 0.0 {
        return Err("text needs positive font size and nonnegative padding".into());
    }
    let family = element.attributes.get("font-family").map(String::as_str);
    let requested_size = element.attributes.contains_key("font-size").then_some(size);
    let wrap = match element.attributes.get("text-wrap").map(String::as_str) {
        None | Some("wrap") => true,
        Some("nowrap") => false,
        _ => return Err("'text-wrap' requires wrap or nowrap".into()),
    };
    let color = if label {
        color(element, "font-color", Color::WHITE)?
    } else if element.attributes.contains_key("font-color") {
        color(element, "font-color", Color::BLACK)?
    } else {
        color(element, "fill", Color::BLACK)?
    };
    Ok(Text {
        content: element
            .attributes
            .get("text")
            .cloned()
            .unwrap_or_else(|| element.text.trim().to_owned()),
        font: SceneFont::select(family, requested_size),
        padding,
        horizontal: alignment(element, "text-align-x", ["left", "center", "right"], label)?,
        vertical: alignment(element, "text-align-y", ["top", "middle", "bottom"], label)?,
        wrap,
        color,
    })
}

fn alignment(element: &Element, key: &str, names: [&str; 3], label: bool) -> Result<f32, String> {
    let value = element
        .attributes
        .get(key)
        .map(String::as_str)
        .unwrap_or(names[usize::from(label)]);
    names
        .iter()
        .position(|name| *name == value)
        .map(|index| index as f32 / 2.0)
        .ok_or_else(|| format!("invalid '{key}' on <text>"))
}

impl Text {
    pub(crate) fn draw(&self, canvas: &Canvas, bounds: Rect) {
        let mut content = bounds;
        content.inset((self.padding, self.padding));
        if content.is_empty() || self.color.a() == 0 || self.content.is_empty() {
            return;
        }
        let mut paint = Paint::default();
        paint.set_color(self.color).set_anti_alias(true);
        let (cell_height, advance) = self.font.layout();
        let lines = lines(
            &self.content,
            |line| self.font.width(line),
            content.width(),
            self.wrap,
        );
        let height = cell_height + (lines.len().saturating_sub(1) as f32) * advance;
        let mut y = content.top + self.vertical * (content.height() - height).max(0.0);
        let saved = canvas.save();
        canvas.clip_rect(content, None, false);
        for line in lines {
            let x = content.left + self.horizontal * (content.width() - line.width).max(0.0);
            self.font.draw(canvas, &paint, line.text.as_ref(), x, y);
            y += advance;
        }
        canvas.restore_to_count(saved);
    }
}
