use crate::jayess_scene_shape::{Geometry, Shape};
use crate::jayess_xml_tree::Element;
use skia_safe::{
    path_utils::fill_path_with_paint, Contains, Paint, Path, PathBuilder, Point, RRect,
};

pub(crate) fn hits(element: &Element, shapes: &[Shape], point: Point) -> bool {
    shapes.iter().any(|shape| element_contains(element, shape, point))
}

pub(crate) fn element_contains(element: &Element, shape: &Shape, point: Point) -> bool {
    match element.attributes.get("pointer-events").map(String::as_str) {
        Some("none") => false,
        Some("bounding-box") => shape.bounds.contains(point),
        _ => contains(shape, point),
    }
}

pub(crate) fn contains(shape: &Shape, point: Point) -> bool {
    if !shape.ink_bounds().contains(point) {
        return false;
    }
    if shape
        .label
        .as_ref()
        .and_then(|text| text.content_bounds(shape.bounds))
        .is_some_and(|rect| rect.contains(point))
    {
        return true;
    }

    let path = match &shape.geometry {
        Geometry::Rectangle => Path::rect(shape.bounds, None),
        Geometry::Rounded(rect) => Path::rrect(rect, None),
        Geometry::Ellipse => Path::oval(shape.bounds, None),
        Geometry::Capsule => {
            let radius = shape.capsule_radius();
            Path::rrect(RRect::new_rect_xy(shape.bounds, radius, radius), None)
        }
        Geometry::Path(path) => path.clone(),
        Geometry::Text(text) => {
            return text
                .content_bounds(shape.bounds)
                .is_some_and(|rect| rect.contains(point));
        }
        Geometry::Image(_) => return true,
    };
    if shape.style.fill.a() > 0 && path.contains(point) {
        return true;
    }
    if !shape.has_outline() {
        return false;
    }
    let mut paint = Paint::default();
    shape.outline_paint(&mut paint);
    let mut outline = PathBuilder::new();
    fill_path_with_paint(&path, &paint, &mut outline, None, None) && outline.contains(point)
}
