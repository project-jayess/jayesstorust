use crate::jayess_scene_interaction::Interaction;
use crate::jayess_scene_model::SceneFrame;
use crate::jayess_scene_scroll_state::PaneKey;
use crate::jayess_scene_text_focus::Target;
use crate::jayess_scene_views::Layer;
use skia_safe::{Canvas, Paint, Rect};

// Shape ink bounds include round stroke joins. Round out and add one pixel
// on each edge for antialias coverage at fractional coordinates.
pub(crate) fn pixel_bounds(bounds: Rect) -> Rect {
    Rect::new(
        bounds.left.floor() - 1.0,
        bounds.top.floor() - 1.0,
        bounds.right.ceil() + 1.0,
        bounds.bottom.ceil() + 1.0,
    )
}

pub(crate) fn damage(before: &SceneFrame, after: &SceneFrame) -> Option<Rect> {
    // Attribute updates preserve the tree, so slots stay aligned even when hidden.
    debug_assert_eq!(before.shapes.len(), after.shapes.len());
    before
        .shapes
        .iter()
        .zip(&after.shapes)
        .filter(|(old, new)| old != new)
        .flat_map(|(old, new)| old.iter().chain(new))
        .map(|shape| pixel_bounds(shape.ink_bounds()))
        .reduce(Rect::join2)
}

pub(crate) fn can_clip(before: &SceneFrame, after: &SceneFrame, clip: Rect) -> bool {
    // A changed shadow can leave pixels well outside the original geometry.
    if before.views.has_clips()
        || after.views.has_clips()
        || before.views.has_anchors()
        || after.views.has_anchors()
        || before
            .shapes
            .iter()
            .chain(&after.shapes)
            .flatten()
            .any(|shape| shape.shadow.is_some())
    {
        return false;
    }
    // Skia's antialiased path and stroke coverage can differ with a device clip.
    // Repaint the whole scene when the dirty region intersects one of them.
    !after.shapes.iter().flatten().any(|shape| {
        shape.requires_unclipped_paint() && clip.intersects(pixel_bounds(shape.ink_bounds()))
    })
}

pub(crate) fn paint_scene(
    canvas: &Canvas,
    scene: &SceneFrame,
    clip: Option<Rect>,
    interaction: &Interaction,
) {
    let saved = clip.map(|rect| {
        let saved = canvas.save();
        canvas.clip_rect(rect, None, false);
        saved
    });
    canvas.clear(scene.background);
    let size = canvas.base_layer_size();
    let bounds = Rect::from_wh(size.width as f32, size.height as f32);
    let scroll = interaction.scroll.borrow();
    let overlay = interaction.overlay();
    let positions = scene.views.positions(bounds, &scroll);
    let mut paint = Paint::default();
    paint.set_anti_alias(scene.antialias);
    for layer in scene.views.layers() {
        let (Layer::Contents(slot) | Layer::Bars(slot)) = layer;
        let placement = positions[slot];
        if placement.clip.is_empty() {
            continue;
        }
        let [x, y] = placement.shift;
        let placement_save = (placement.clip != bounds || [x, y] != [0.0; 2]).then(|| {
            let saved = canvas.save();
            canvas.clip_rect(placement.clip, None, false);
            canvas.translate((x, y));
            saved
        });
        match layer {
            Layer::Contents(_) => {
                for (copy, shape) in scene.shapes[slot].iter().enumerate() {
                    if clip.is_some_and(|rect| {
                        let mut ink = pixel_bounds(shape.ink_bounds());
                        ink.offset((x, y));
                        !rect.intersects(ink)
                    }) {
                        continue;
                    }
                    let target = Target { slot, copy };
                    let view = overlay.as_ref().filter(|view| view.target == target);
                    let offset = scroll.raw(PaneKey::Text(target));
                    shape.draw(canvas, &mut paint, view, offset);
                }
            }
            Layer::Bars(_) => {
                let group = scene.views.group(slot).expect("group layer needs viewport");
                let offset = scroll.get(PaneKey::Group(slot), &group.viewport);
                crate::jayess_scene_bars::paint(canvas, &group.viewport, offset);
            }
        }
        if let Some(saved) = placement_save {
            canvas.restore_to_count(saved);
        }
    }
    if let Some(saved) = saved {
        canvas.restore_to_count(saved);
    }
    interaction.stats.paint(clip.is_some());
}
