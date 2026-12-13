use crate::jayess_scene_flex::FLEX_ATTRIBUTES;
use crate::jayess_scene_geometry::{attrs, color, dimensions, flag};
use crate::jayess_scene_layout::Layout;
use crate::jayess_scene_shape::Shape;
use crate::jayess_scene_shape_model::normalize_shapes;
use crate::jayess_scene_size::{box_size, BOX_ATTRIBUTES};
use crate::jayess_scene_viewport::{Overflow, ATTRIBUTES as OVERFLOW_ATTRIBUTES};
use crate::jayess_scene_views::{GroupBox, SceneViews};
use crate::jayess_xml_tree::Element;
use skia_safe::{Color, Point, Rect};
use std::{collections::BTreeSet, rc::Rc};

pub(crate) struct SceneFrame {
    pub(crate) width: f32,
    pub(crate) height: f32,
    pub(crate) background: Color,
    pub(crate) antialias: bool,
    pub(crate) shapes: Vec<Vec<Shape>>,
    pub(crate) views: SceneViews,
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

    let background = color(root, "background", Color::TRANSPARENT)?;
    let antialias = flag(root, "antialias", true)?;
    let mut shapes_by_slot = Vec::new();
    let mut groups = Vec::new();
    let mut view_parents = Vec::new();
    let mut tree_parents = Vec::new();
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
        let parent_index = element.parent.ok_or("scene element has no parent")?;
        let parent = &mut parents[parent_index];
        let parent_layout = parent
            .layout
            .as_mut()
            .ok_or("only scenes and groups can contain shapes")?;
        if let Some(id) = element.attributes.get("id") {
            if !ids.insert(id) {
                return Err(format!("duplicate scene id '{id}'"));
            }
        }

        let fixed = element
            .attributes
            .get("position")
            .is_some_and(|value| value == "fixed");
        let basis = if fixed {
            (width, height)
        } else {
            parent_layout.content_size
        };
        let visible = flag(element, "visible", true)? && parent.visible;
        let (origin, allocated) = parent_layout.place(parent.origin, element, visible)?;
        if !origin.is_finite() {
            return Err("scene coordinates overflowed".into());
        }
        let mut group = None;
        let layout = if element.name == "group" {
            let mut allowed = vec![
                "x", "y", "xy", "visible", "id", "layout", "position", "padding", "gap", "align",
                "justify", "anchor",
            ];
            allowed.extend_from_slice(BOX_ATTRIBUTES);
            allowed.extend_from_slice(FLEX_ATTRIBUTES);
            allowed.extend_from_slice(OVERFLOW_ATTRIBUTES);
            attrs(element, &allowed)?;
            let size = match allocated {
                Some(size) => size,
                None => box_size(element, basis, Some(basis))?,
            };
            let overflow = Overflow::parse(element, true)?;
            let bounds = Rect::from_xywh(origin.x, origin.y, size.0, size.1);
            if !bounds.is_finite() {
                return Err("group bounds must be finite".into());
            }
            if visible {
                group = Some(GroupBox {
                    id: element.attributes.get("id").map(|id| Rc::from(id.as_str())),
                    bounds,
                    overflow,
                });
            }
            Some(Layout::parse(element, size, &children[index])?)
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
        shapes_by_slot.push(shapes);
        groups.push(group);
        let parent_slot = parent_index.checked_sub(1);
        tree_parents.push(parent_slot);
        view_parents.push(if fixed { None } else { parent_slot });
    }
    let anchors = crate::jayess_scene_anchor::resolve(tree, &shapes_by_slot, &groups)?;
    let views = SceneViews::new(&shapes_by_slot, groups, view_parents, tree_parents, anchors);
    Ok(SceneFrame {
        width,
        height,
        background,
        antialias,
        shapes: shapes_by_slot,
        views,
    })
}
use crate::jayess_scene_image::{self as image, Images};
