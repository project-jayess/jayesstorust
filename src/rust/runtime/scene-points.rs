use crate::jayess_scene_geometry::number;
use crate::jayess_xml_tree::Element;
use skia_safe::Point;

pub(crate) fn origin(element: &Element) -> Result<Point, String> {
    if let Some(text) = element.attributes.get("xy") {
        return parse_points(text, 0.0, 0.0)
            .filter(|points| points.len() == 1)
            .map(|points| points[0])
            .ok_or_else(|| format!("'xy' requires one coordinate tuple on <{}>", element.name));
    }
    Ok(Point::new(
        number(element, "x", Some(0.0))?,
        number(element, "y", Some(0.0))?,
    ))
}

pub(crate) fn parse_points(mut text: &str, x: f32, y: f32) -> Option<Vec<Point>> {
    let mut points = Vec::new();
    loop {
        let (pair, rest) = text.trim_start().strip_prefix('(')?.split_once(')')?;
        let (first, second) = pair.split_once(',')?;
        let point = Point::new(
            x + first.trim().parse::<f32>().ok()?,
            y + second.trim().parse::<f32>().ok()?,
        );
        if !point.x.is_finite() || !point.y.is_finite() {
            return None;
        }
        points.push(point);
        if rest.trim().is_empty() {
            return Some(points);
        }
        text = rest.trim_start().strip_prefix(',')?;
    }
}
