use crate::jayess_scene_flex::FLEX_ATTRIBUTES;
use crate::jayess_scene_geometry::attrs;
use crate::jayess_scene_points::parse_points;
use crate::jayess_scene_shadow::shadow;
use crate::jayess_scene_shape::{Geometry, Shape};
use crate::jayess_scene_size::{box_size, Size, BOX_ATTRIBUTES};
use crate::jayess_scene_style::{corner_radii, style};
use crate::jayess_scene_text::{label, TEXT_ATTRIBUTES};
use crate::jayess_scene_viewport::ATTRIBUTES as OVERFLOW_ATTRIBUTES;
use crate::jayess_xml_tree::Element;
use skia_safe::{Path, PathBuilder, Point, RRect, Rect, Vector};
use std::rc::Rc;

pub(crate) fn normalize_shapes(
    element: &Element,
    x: f32,
    y: f32,
    basis: Size,
    allocated: Option<Size>,
) -> Result<Vec<Shape>, String> {
    let name = element.name.as_str();
    if name == "text" {
        return crate::jayess_scene_text::normalize(element, x, y, basis, allocated)
            .map(|text| vec![text]);
    }
    let open = matches!(name, "line" | "polyline");
    let repeatable = matches!(name, "rectangle" | "ellipse" | "capsule" | "semiellipse");
    let geometry_attributes = match name {
        "rectangle" | "ellipse" | "capsule" | "semiellipse" | "triangle" => BOX_ATTRIBUTES,
        "polygon" | "line" | "polyline" => &["points"],
        "pixel" => &[],
        _ => return Err(format!("unsupported scene element <{name}>")),
    };
    let mut allowed = vec!["x", "y", "xy", "visible", "id", "position", "opacity"];
    if !open {
        allowed.push("fill");
        if name != "pixel" { allowed.push("fill-gradient"); }
    }
    if name != "pixel" {
        allowed.extend(["outline", "outline-thickness", "outline-opacity"]);
    }
    if name == "rectangle" {
        allowed.push("corners");
    }
    if !open && name != "pixel" {
        allowed.push("shadow");
        allowed.extend_from_slice(TEXT_ATTRIBUTES);
        allowed.extend_from_slice(OVERFLOW_ATTRIBUTES);
    }
    allowed.extend_from_slice(geometry_attributes);
    if name != "pixel" {
        allowed.extend_from_slice(FLEX_ATTRIBUTES);
    }
    if geometry_attributes == BOX_ATTRIBUTES {
        allowed.push("points");
    }
    attrs(element, &allowed)?;
    let radii = corner_radii(element)?;
    let style = style(element)?;
    let shadow = shadow(element)?;
    let label = label(element)?.map(Rc::new);

    let geometry = if let Some(text) = element.attributes.get("points") {
        let points =
            parse_points(text, x, y).ok_or_else(|| format!("invalid 'points' on <{name}>"))?;
        if repeatable {
            let size = match allocated {
                Some(size) => size,
                None => box_size(element, basis, None)?,
            };
            points
                .into_iter()
                .map(|p| box_geometry(name, p, size, radii.as_ref()))
                .collect::<Result<Vec<_>, _>>()?
        } else {
            let min = if open { 2 } else { 3 };
            if points.len() < min || (matches!(name, "line" | "triangle") && points.len() != min) {
                return Err(format!("wrong number of 'points' on <{name}>"));
            }
            let bounds = Rect::bounds(&points).ok_or("invalid point bounds")?;
            vec![(
                bounds,
                Geometry::Path(Path::polygon(&points, !open, None, None)),
            )]
        }
    } else if open || name == "polygon" {
        return Err(format!("missing 'points' on <{name}>"));
    } else {
        let size = match allocated {
            Some(size) => size,
            None => box_size(element, basis, (name == "pixel").then_some((1.0, 1.0)))?,
        };
        vec![box_geometry(name, Point::new(x, y), size, radii.as_ref())?]
    };

    geometry
        .into_iter()
        .map(|(bounds, geometry)| {
            let shape = Shape {
                bounds,
                geometry,
                style: style.clone(),
                shadow,
                label: label.clone(),
            };
            if !shape.ink_bounds().is_finite() || shadow.is_some_and(|effect| !effect.fits(bounds))
            {
                return Err("shape ink bounds must be finite".into());
            }
            Ok(shape)
        })
        .collect()
}

fn box_geometry(
    name: &str,
    origin: Point,
    (w, h): (f32, f32),
    radii: Option<&[Vector; 4]>,
) -> Result<(Rect, Geometry), String> {
    let Point { x, y } = origin;
    let bounds = Rect::from_xywh(x, y, w, h);
    if w < 0.0 || h < 0.0 || !bounds.is_finite() {
        return Err("shape bounds must be finite with nonnegative dimensions".into());
    }
    let geometry = match name {
        "ellipse" => Geometry::Ellipse,
        "capsule" => Geometry::Capsule,
        "triangle" => Geometry::Path(Path::polygon(
            &[
                Point::new(x + w / 2.0, y),
                Point::new(bounds.right, bounds.bottom),
                Point::new(x, bounds.bottom),
            ],
            true,
            None,
            None,
        )),
        "semiellipse" => {
            let oval = Rect::new(x, y, bounds.right, bounds.bottom + h);
            if !oval.is_finite() {
                return Err("semiellipse oval must be finite".into());
            }
            let mut builder = PathBuilder::new();
            Geometry::Path(builder.add_arc(oval, 180.0, 180.0).close().detach())
        }
        _ => radii.map_or(Geometry::Rectangle, |radii| {
            Geometry::Rounded(RRect::new_rect_radii(bounds, radii))
        }),
    };
    Ok((bounds, geometry))
}
