use crate::jayess_scene_flex::FLEX_ATTRIBUTES;
use crate::jayess_scene_geometry::{attrs, color, dimensions, flag};
use crate::jayess_scene_layout::Layout;
use crate::jayess_scene_shape::Shape;
use crate::jayess_scene_shape_model::normalize_shapes;
use crate::jayess_scene_size::{box_size, BOX_ATTRIBUTES};
use crate::jayess_xml_tree::Element;
use skia_safe::{Color, Point};
use std::{collections::BTreeSet, rc::Rc};

pub(crate) struct SceneFrame {
    pub(crate) width: f32,
    pub(crate) height: f32,
    pub(crate) background: Color,
    pub(crate) antialias: bool,
    pub(crate) shapes: Vec<Vec<Shape>>,
}

struct Placement {
    origin: Point,
    visible: bool,
    layout: Option<Layout>,
}

pub(crate) fn normalize(
    tree: &[Element],
    images: &mut Rc<Images>,
    elapsed: u64,
) -> Result<SceneFrame, String> {
    let root = tree.first().ok_or("missing scene root")?;
    if !matches!(root.name.as_str(), "scene" | "canvas") {
        return Err("expected a <scene> or <canvas> root".into());
    }
    attrs(
        root,
        &[
            "width",
            "height",
            "w",
            "h",
            "background",
            "antialias",
            "layout",
            "title",
            "padding",
            "gap",
            "align",
            "justify",
        ],
    )?;
    let (width, height) = dimensions(root, None)?;
    if [width, height]
        .into_iter()
        .any(|size| size < 1.0 || size.fract() != 0.0 || f64::from(size) > f64::from(i32::MAX))
    {
        return Err("scene dimensions must be positive integers".into());
    }

    let mut scene = SceneFrame {
        width,
        height,
        background: color(root, "background", Color::TRANSPARENT)?,
        antialias: flag(root, "antialias", true)?,
        shapes: Vec::new(),
    };
    let mut children = vec![Vec::new(); tree.len()];
    for element in tree.iter().skip(1) {
        children[element.parent.ok_or("scene element has no parent")?].push(element);
    }
    let mut parents = vec![Placement {
        origin: Point::new(0.0, 0.0),
        visible: true,
        layout: Some(Layout::parse(root, (width, height), &children[0])?),
    }];
    let mut ids = BTreeSet::new();
    for (index, element) in tree.iter().enumerate().skip(1) {
        let parent = &mut parents[element.parent.ok_or("scene element has no parent")?];
        let parent_layout = parent
            .layout
            .as_mut()
            .ok_or("only scenes and groups can contain shapes")?;
        if let Some(id) = element.attributes.get("id") {
            if !ids.insert(id) {
                return Err(format!("duplicate scene id '{id}'"));
            }
        }

        let basis = if element
            .attributes
            .get("position")
            .is_some_and(|value| value == "fixed")
        {
            (width, height)
        } else {
            parent_layout.content_size
        };
        let visible = flag(element, "visible", true)? && parent.visible;
        let (origin, allocated) = parent_layout.place(parent.origin, element, visible)?;
        if !origin.is_finite() {
            return Err("scene coordinates overflowed".into());
        }
        let layout = if element.name == "group" {
            let mut allowed = vec![
                "x", "y", "xy", "visible", "id", "layout", "position", "padding", "gap", "align",
                "justify",
            ];
            allowed.extend_from_slice(BOX_ATTRIBUTES);
            allowed.extend_from_slice(FLEX_ATTRIBUTES);
            attrs(element, &allowed)?;
            Some(Layout::parse(
                element,
                match allocated {
                    Some(size) => size,
                    None => box_size(element, basis, Some(basis))?,
                },
                &children[index],
            )?)
        } else {
            None
        };
        let mut shapes = if layout.is_some() {
            Vec::new()
        } else if element.name == "image" {
            vec![image::normalize(
                element, origin.x, origin.y, basis, allocated, images, elapsed,
            )?]
        } else {
            normalize_shapes(element, origin.x, origin.y, basis, allocated)?
        };
        parents.push(Placement {
            origin,
            visible,
            layout,
        });
        if !visible {
            shapes.clear();
        }
        scene.shapes.push(shapes);
    }
    Ok(scene)
}
use crate::jayess_scene_image::{self as image, Images};
