use crate::jayess_scene_model::SceneFrame;
use skia_safe::{Canvas, Paint, Rect};

// Shape ink bounds include round stroke joins. Round out and add one pixel
// on each edge for antialias coverage at fractional coordinates.
fn pixel_bounds(bounds: Rect) -> Rect {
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
    if before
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

pub(crate) fn paint_scene(canvas: &Canvas, scene: &SceneFrame, clip: Option<Rect>) {
    let saved = clip.map(|rect| {
        let saved = canvas.save();
        canvas.clip_rect(rect, None, false);
        saved
    });
    canvas.clear(scene.background);
    let mut paint = Paint::default();
    paint.set_anti_alias(scene.antialias);
    for shape in scene.shapes.iter().flatten() {
        if clip.is_some_and(|rect| !rect.intersects(pixel_bounds(shape.ink_bounds()))) {
            continue;
        }
        shape.draw(canvas, &mut paint);
    }
    if let Some(saved) = saved {
        canvas.restore_to_count(saved);
    }
}
