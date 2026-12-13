use crate::jayess_scene_hit_geometry::element_contains;
use crate::jayess_scene_input::Input;
use crate::jayess_scene_interaction::{event, Event};
use crate::jayess_scene_scroll_state::{Drag, PaneKey, ScrollState};
use crate::jayess_scene_text_focus::Target;
use crate::jayess_scene_viewport::{Offset, Viewport};
use crate::jayess_scene_views::{Layer, Placement};
use crate::jayess_skia_raster::RasterSurface;
use crate::jayess_skia_scene::{repaint_scroll, AttachedScene, Scene};
use skia_safe::{Contains, Point};
use std::rc::Rc;

pub(crate) fn dispatch(
    surface: &RasterSurface,
    attached: &AttachedScene,
    input: &Input,
    positions: &[Placement],
    events: &mut Vec<Event>,
) -> bool {
    let kind = input.kind.as_ref();
    let left = input.button.as_deref() == Some("left");
    let scene = &attached.model;
    let (consumed, changed) = {
        let mut scroll = attached.interaction.scroll.borrow_mut();
        let drag = scroll.drag;
        match (kind, left, drag, input.point()) {
            ("blur" | "close" | "mouseLeave", _, _, _) => {
                scroll.drag = None;
                (false, None)
            }
            ("mouseMove", _, Some(drag), Some(point))
            | ("mouseUp", true, Some(drag), Some(point)) => {
                let changed = move_bar(scene, &mut scroll, positions, point, drag);
                if kind == "mouseUp" {
                    scroll.drag = None;
                }
                (true, changed)
            }
            ("mouseUp", true, Some(_), None) => {
                scroll.drag = None;
                (true, None)
            }
            ("mouseDown", true, _, Some(point)) => {
                let next = start_bar(scene, &scroll, positions, point);
                scroll.drag = next;
                let changed =
                    next.and_then(|drag| move_bar(scene, &mut scroll, positions, point, drag));
                (next.is_some(), changed)
            }
            ("wheel", _, _, Some(point)) => {
                let changed = wheel(scene, &mut scroll, positions, point, input.wheel);
                (changed.is_some(), changed)
            }
            _ => (false, None),
        }
    };
    if let Some((key, old)) = changed {
        repaint_scroll(surface, attached, Some((key, old)));
        if let Some(id) = scene.id(slot(key)) {
            events.push(event(
                "scroll",
                Rc::from(id),
                (input.x, input.y),
                input.button.clone(),
                false,
            ));
        }
    }
    consumed
}

fn slot(key: PaneKey) -> usize {
    match key {
        PaneKey::Group(slot) => slot,
        PaneKey::Text(target) => target.slot,
    }
}

fn move_bar(
    scene: &Scene,
    scroll: &mut ScrollState,
    positions: &[Placement],
    point: Point,
    drag: Drag,
) -> Option<(PaneKey, Offset)> {
    let view = scene.viewport(drag.key)?;
    let old = scroll.get(drag.key, &view);
    let bar = view.bar(drag.axis, old)?;
    let local = positions[slot(drag.key)].local(point);
    scroll
        .change(drag.key, &view, bar.drag(local, drag.grab, old))
        .then_some((drag.key, old))
}

fn start_bar(
    scene: &Scene,
    scroll: &ScrollState,
    positions: &[Placement],
    point: Point,
) -> Option<Drag> {
    let (slot, key) = top_layer(scene, scroll, positions, point)?;
    let key = key?;
    let view = scene.viewport(key)?;
    let local = positions[slot].local(point);
    bar_at(&view, scroll, key, local).map(|(axis, grab)| Drag { key, axis, grab })
}

fn bar_at(
    view: &Viewport,
    scroll: &ScrollState,
    key: PaneKey,
    local: Point,
) -> Option<(usize, f32)> {
    let offset = scroll.get(key, view);
    (0..2).find_map(|axis| {
        let bar = view.bar(axis, offset)?;
        bar.track.contains(local).then(|| (axis, bar.grab(local)))
    })
}

fn wheel(
    scene: &Scene,
    scroll: &mut ScrollState,
    positions: &[Placement],
    point: Point,
    delta: [f32; 2],
) -> Option<(PaneKey, Offset)> {
    let (slot, top) = top_layer(scene, scroll, positions, point)?;
    top.into_iter()
        .chain(scene.views().ancestors(slot).map(PaneKey::Group))
        .find_map(|key| {
            let view = scene.viewport(key)?;
            let old = scroll.get(key, &view);
            scroll
                .change(key, &view, view.wheel(old, delta))
                .then_some((key, old))
        })
}

fn top_layer(
    scene: &Scene,
    scroll: &ScrollState,
    positions: &[Placement],
    point: Point,
) -> Option<(usize, Option<PaneKey>)> {
    for layer in scene.views().layers().rev() {
        let (Layer::Contents(slot) | Layer::Bars(slot)) = layer;
        let element = &scene.elements[slot + 1];
        if element.attributes.get("pointer-events").map(String::as_str) == Some("none") {
            continue;
        }
        let placement = positions[slot];
        if !placement.clip.contains(point) {
            continue;
        }
        let local = placement.local(point);
        let group = scene.views().group(slot);
        if layer == Layer::Bars(slot) {
            let group = group.expect("group layer needs viewport");
            let key = PaneKey::Group(slot);
            if bar_at(&group.viewport, scroll, key, local).is_some() {
                return Some((slot, Some(key)));
            }
            continue;
        }
        for (copy, shape) in scene.shapes(slot).iter().enumerate().rev() {
            let text = shape
                .text()
                .and_then(|text| text.content_bounds(shape.bounds));
            if text.is_some_and(|bounds| bounds.contains(local)) {
                return Some((slot, Some(PaneKey::Text(Target { slot, copy }))));
            }
            if element_contains(element, shape, local) {
                return Some((slot, None));
            }
        }
        if group.is_some_and(|group| group.viewport.bounds.contains(local)) {
            return Some((slot, Some(PaneKey::Group(slot))));
        }
    }
    None
}
