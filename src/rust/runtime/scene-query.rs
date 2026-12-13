use crate::jayess_scene_hit_geometry;
use crate::jayess_scene_views::{Layer, Placement};
use crate::jayess_skia_raster::RasterSurface;
use crate::jayess_skia_scene::{AttachedScene, Scene};
use crate::jayess_xml_tree::Element;
use skia_safe::{Contains, Point, Rect};
use std::{cell::RefCell, collections::BTreeMap, rc::Rc};

type Attributes = Rc<RefCell<BTreeMap<Rc<str>, Rc<str>>>>;
type ElementRecord = Rc<RefCell<(Rc<str>, Rc<str>, Attributes)>>;

fn snapshot((id, element): (&str, &Element)) -> ElementRecord {
    let attributes = element
        .attributes
        .iter()
        .map(|(name, value)| (Rc::from(name.as_str()), Rc::from(value.as_str())))
        .collect();
    Rc::new(RefCell::new((
        Rc::from(id),
        Rc::from(element.name.as_str()),
        Rc::new(RefCell::new(attributes)),
    )))
}

pub(crate) fn find_element(surface: RasterSurface, id: Rc<str>) -> Option<ElementRecord> {
    let attached = surface.borrow().attachment::<AttachedScene>()?;
    attached
        .model
        .element(&id)
        .map(|element| snapshot((&id, element)))
}

type Bounds = Rc<RefCell<(f64, f64, f64, f64)>>;

pub(crate) fn element_bounds(surface: RasterSurface, id: Rc<str>) -> Option<Bounds> {
    let attached = surface.borrow().attachment::<AttachedScene>()?;
    let (slot, shapes) = attached.model.slot(&id)?;
    let bounds = attached
        .model
        .views()
        .group(slot)
        .map(|group| group.viewport.bounds)
        .or_else(|| shapes.iter().map(|shape| shape.bounds).reduce(Rect::join2))?;
    let [x, y] = attached.positions(&surface)[slot].shift;
    Some(Rc::new(RefCell::new((
        f64::from(bounds.left + x),
        f64::from(bounds.top + y),
        f64::from(bounds.width()),
        f64::from(bounds.height()),
    ))))
}

fn target(surface: &RasterSurface, x: f64, y: f64) -> Option<(Rc<AttachedScene>, Point)> {
    let canvas = surface.borrow();
    if !(0.0..f64::from(canvas.width())).contains(&x)
        || !(0.0..f64::from(canvas.height())).contains(&y)
    {
        return None;
    }
    Some((
        canvas.attachment::<AttachedScene>()?,
        Point::new(x as f32, y as f32),
    ))
}

fn hits<'a>(
    scene: &'a Scene,
    point: Point,
    positions: &'a [Placement],
) -> impl Iterator<Item = (&'a str, &'a Element)> {
    scene.views().layers().rev().filter_map(move |layer| {
        let Layer::Contents(slot) = layer else {
            return None;
        };
        let element = &scene.elements[slot + 1];
        let shapes = scene.shapes(slot);
        let id = element.attributes.get("id")?;
        let placement = positions[slot];
        if !placement.clip.contains(point) {
            return None;
        }
        let local = placement.local(point);
        jayess_scene_hit_geometry::hits(element, shapes, local).then_some((id.as_str(), element))
    })
}

pub(crate) fn hit_element(surface: RasterSurface, x: f64, y: f64) -> Option<ElementRecord> {
    let (attached, point) = target(&surface, x, y)?;
    let positions = attached.positions(&surface);
    let first = hits(&attached.model, point, &positions).next();
    first.map(snapshot)
}

pub(crate) fn hit_id(scene: &Scene, point: Point, positions: &[Placement]) -> Option<Rc<str>> {
    let first = hits(scene, point, positions).next();
    first.map(|(id, _)| Rc::from(id))
}

pub(crate) fn hit_elements(surface: RasterSurface, x: f64, y: f64) -> Rc<Vec<ElementRecord>> {
    let elements = target(&surface, x, y).map(|(attached, point)| {
        let positions = attached.positions(&surface);
        hits(&attached.model, point, &positions)
            .map(snapshot)
            .collect()
    });
    Rc::new(elements.unwrap_or_default())
}
