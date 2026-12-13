use crate::jayess_scene_paint::{paint_scene, pixel_bounds};
use crate::jayess_scene_scroll_state::PaneKey;
use crate::jayess_scene_shape::Geometry;
use crate::jayess_scene_viewport::Offset;
use crate::jayess_skia_raster::Raster;
use crate::jayess_skia_scene::AttachedScene;
use skia_safe::{canvas::SrcRectConstraint, BlendMode, Paint, Rect};

pub(crate) fn try_copy(
    raster: &mut Raster,
    attached: &AttachedScene,
    key: PaneKey,
    old: Offset,
) -> bool {
    let PaneKey::Group(slot) = key else {
        return false;
    };
    let scene = &attached.model;
    let Some(group) = scene.views().group(slot) else {
        return false;
    };
    if raster.attachment_changed()
        || raster.device_backed()
        || scene.views().has_anchors()
        || scene.views().ancestors(slot).next().is_some()
        || group
            .viewport
            .overflow
            .visible()
            .into_iter()
            .any(|visible| visible)
    {
        return false;
    }
    let frame = Rect::from_wh(raster.width() as f32, raster.height() as f32);
    let viewport = group.viewport.visible;
    let mut visible = viewport;
    if !visible.intersect(frame)
        || visible != viewport
        || !isolated(attached, slot, group.viewport.bounds)
    {
        return false;
    }
    let new = attached
        .interaction
        .scroll
        .borrow()
        .get(key, &group.viewport);
    let (x, y) = (old[0] - new[0], old[1] - new[1]);
    if [
        x,
        y,
        visible.left,
        visible.top,
        visible.right,
        visible.bottom,
    ]
    .into_iter()
    .any(|n| n.fract() != 0.0)
    {
        return false;
    }
    let mut shifted = visible;
    shifted.offset((x, y));
    let mut retained = visible;
    if !retained.intersect(shifted) || retained == visible {
        return false;
    }
    let mut source = retained;
    source.offset((-x, -y));
    let snapshot = raster.image_snapshot();
    let canvas = raster.canvas();
    let mut paint = Paint::default();
    paint.set_blend_mode(BlendMode::Src);
    canvas.draw_image_rect(
        &snapshot,
        Some((&source, SrcRectConstraint::Strict)),
        retained,
        &paint,
    );
    for strip in exposed(visible, retained) {
        paint_scene(canvas, &scene.frame, Some(strip), &attached.interaction);
    }
    for axis in 0..2 {
        if let Some(bar) = group.viewport.bar(axis, new) {
            paint_scene(canvas, &scene.frame, Some(bar.track), &attached.interaction);
        }
    }
    attached.interaction.stats.copied();
    true
}

fn isolated(attached: &AttachedScene, group: usize, bounds: Rect) -> bool {
    let scene = &attached.model;
    scene.frame.shapes.iter().enumerate().all(|(slot, shapes)| {
        let moves = scene.views().ancestors(slot).any(|parent| parent == group);
        let clipped_group = slot != group
            && scene
                .views()
                .group(slot)
                .is_some_and(|pane| pane.viewport.overflow.visible() != [true; 2]);
        !clipped_group
            && shapes.iter().all(|shape| {
                shape.shadow.is_none()
                    && if moves {
                        matches!(shape.geometry, Geometry::Rectangle)
                            && !shape.requires_unclipped_paint()
                    } else {
                        !pixel_bounds(shape.ink_bounds()).intersects(bounds)
                    }
            })
    })
}

fn exposed(bounds: Rect, retained: Rect) -> impl Iterator<Item = Rect> {
    [
        Rect::new(bounds.left, bounds.top, bounds.right, retained.top),
        Rect::new(bounds.left, retained.bottom, bounds.right, bounds.bottom),
        Rect::new(bounds.left, retained.top, retained.left, retained.bottom),
        Rect::new(retained.right, retained.top, bounds.right, retained.bottom),
    ]
    .into_iter()
    .filter(|rect| !rect.is_empty())
}
