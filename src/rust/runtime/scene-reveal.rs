use crate::jayess_scene_interaction::Interaction;
use crate::jayess_scene_scroll_state::PaneKey;
use crate::jayess_scene_viewport::Viewport;
use crate::jayess_skia_raster::RasterSurface;
use crate::jayess_skia_scene::{repaint_scroll, AttachedScene, Scene};
use skia_safe::Rect;
use std::rc::Rc;

pub(crate) fn panes(scene: &Scene, slot: usize) -> impl Iterator<Item = (PaneKey, Viewport)> + '_ {
    scene.views().ancestors(slot).filter_map(|slot| {
        let key = PaneKey::Group(slot);
        scene.viewport(key).map(|view| (key, view))
    })
}

pub(crate) fn follow(
    interaction: &Interaction,
    mut rect: Rect,
    panes: impl Iterator<Item = (PaneKey, Viewport)>,
) -> bool {
    let mut scroll = interaction.scroll.borrow_mut();
    let mut changed = false;
    for (key, view) in panes {
        let offset = view.follow(scroll.get(key, &view), rect);
        changed |= scroll.change(key, &view, offset);
        rect.offset((-offset[0], -offset[1]));
        rect = view.clip(rect);
        if rect.is_empty() {
            break;
        }
    }
    changed
}

pub(crate) fn reveal(surface: RasterSurface, id: Rc<str>) -> bool {
    let Some(attached) = surface.borrow().attachment::<AttachedScene>() else {
        return false;
    };
    let Some((slot, shapes)) = attached.model.slot(&id) else {
        return false;
    };
    let bounds = attached
        .model
        .views()
        .group(slot)
        .map(|group| group.viewport.bounds)
        .or_else(|| shapes.iter().map(|shape| shape.bounds).reduce(Rect::join2));
    let Some(bounds) = bounds else { return false };
    if !follow(&attached.interaction, bounds, panes(&attached.model, slot)) {
        return false;
    }
    repaint_scroll(&surface, &attached, None);
    true
}
