pub(crate) use crate::jayess_scene_attributes::{edit_text, set_attribute, set_attributes};
pub(crate) use crate::jayess_scene_data::Scene;
use crate::jayess_scene_bindings::{Binding, Markup};
use crate::jayess_scene_interaction::Interaction;
use crate::jayess_scene_paint::{can_clip, damage, paint_scene, pixel_bounds};
use crate::jayess_scene_scroll_state::PaneKey;
use crate::jayess_scene_shape::Shape;
use crate::jayess_scene_text_focus::Overlay;
use crate::jayess_scene_viewport::Offset;
use crate::jayess_scene_views::Placement;
use crate::jayess_skia_raster::{create_canvas, RasterSurface};
use crate::jayess_xml_tree::parse_elements;
use skia_safe::Rect;
use std::{any::Any, rc::Rc};

type SceneHandle = Rc<Scene>;

pub(crate) struct AttachedScene {
    pub(crate) model: SceneHandle,
    pub(crate) interaction: Rc<Interaction>,
}

pub(crate) fn parse_scene(xml: Rc<str>) -> Rc<dyn Any> {
    parse_scene_with_images(xml, (Vec::new(),))
}

pub(crate) fn parse_scene_with_images(xml: Rc<str>, options: ImageOptions<'_>) -> Rc<dyn Any> {
    parse(&xml, options, Rc::default())
}

pub(crate) fn parse_scene_bound(markup: Rc<Markup>) -> Rc<dyn Any> {
    parse_scene_with_images_bound(markup, (Vec::new(),))
}

pub(crate) fn parse_scene_with_images_bound(markup: Rc<Markup>, options: ImageOptions<'_>) -> Rc<dyn Any> {
    parse(&markup.xml, options, markup.bindings.clone())
}

fn parse(xml: &str, options: ImageOptions<'_>, bindings: Rc<Vec<Binding>>) -> SceneHandle {
    parse_elements(xml)
        .and_then(|elements| Scene::prepare(elements, Rc::new(snapshot(options)), 0, bindings))
        .unwrap_or_else(|error| panic!("Jayess XML scene: {error}"))
}

pub(crate) fn render_scene(xml: Rc<str>) -> RasterSurface {
    render_scene_with_images(xml, (Vec::new(),))
}

pub(crate) fn render_scene_with_images(xml: Rc<str>, options: ImageOptions<'_>) -> RasterSurface {
    render(parse(&xml, options, Rc::default()))
}

pub(crate) fn render_scene_bound(markup: Rc<Markup>) -> RasterSurface {
    render_scene_with_images_bound(markup, (Vec::new(),))
}

pub(crate) fn render_scene_with_images_bound(markup: Rc<Markup>, options: ImageOptions<'_>) -> RasterSurface {
    render(parse(&markup.xml, options, markup.bindings.clone()))
}

fn render(scene: SceneHandle) -> RasterSurface {
    let surface = create_canvas(f64::from(scene.frame.width), f64::from(scene.frame.height));
    draw(surface, scene)
}

pub(crate) fn draw_scene(surface: RasterSurface, scene: Rc<dyn Any>) -> RasterSurface {
    draw(
        surface,
        scene
            .downcast::<Scene>()
            .expect("invalid Jayess scene handle"),
    )
}

fn draw(surface: RasterSurface, scene: SceneHandle) -> RasterSurface {
    {
        let mut raster = surface.borrow_mut();
        let interaction = raster
            .attachment::<AttachedScene>()
            .map(|attached| attached.interaction.clone())
            .unwrap_or_default();
        *interaction.pointer.borrow_mut() = Default::default();
        *interaction.control_focus.borrow_mut() = Default::default();
        *interaction.focus.borrow_mut() = None;
        *interaction.scroll.borrow_mut() = Default::default();
        paint_scene(raster.canvas(), &scene.frame, None, &interaction);
        raster.attach(Rc::new(AttachedScene {
            model: scene,
            interaction,
        }));
    }
    crate::jayess_scene_frames::mount(&surface);
    surface
}

pub(crate) fn tick_animations(surface: RasterSurface, millis: f64) -> bool {
    if !millis.is_finite() || millis < 1.0 {
        return false;
    }
    let Some(attached) = surface.borrow().attachment::<AttachedScene>() else {
        return false;
    };
    let scene = &attached.model;
    if !scene.images.has_animations() {
        return false;
    }
    let elapsed = scene.elapsed.saturating_add(millis as u64);
    let Ok(updated) = Scene::prepare(scene.elements.clone(), scene.images.clone(), elapsed, scene.bindings.clone()) else {
        return false;
    };
    apply(surface, &attached, updated, false, false)
}

pub(crate) fn apply(
    surface: RasterSurface,
    attached: &AttachedScene,
    updated: SceneHandle,
    restore_immediate: bool,
    follow_caret: bool,
) -> bool {
    let mut raster = surface.borrow_mut();
    let scene = &attached.model;
    let before = attached.interaction.overlay();
    {
        let mut focus = attached.interaction.focus.borrow_mut();
        if let Some(active) = focus.as_mut() {
            match updated.shape(active.target).and_then(Shape::text) {
                Some(text) if text.options.editable || text.options.selectable => {
                    active.sync(&text.content, &text.options);
                }
                _ => *focus = None,
            }
        }
    }
    let after = attached.interaction.overlay();
    let changed_overlay = (before != after)
        .then(|| {
            overlay_damage(scene, before.as_ref())
                .into_iter()
                .chain(overlay_damage(&updated, after.as_ref()))
        })
        .into_iter()
        .flatten();
    let clip = damage(&scene.frame, &updated.frame)
        .into_iter()
        .chain(changed_overlay)
        .reduce(Rect::join2);
    let changed_views = (scene.views().has_clips() || updated.views().has_clips()
        || scene.views().has_anchors() || updated.views().has_anchors())
        && scene.views() != updated.views();
    attached
        .interaction
        .scroll
        .borrow_mut()
        .reconcile(|key| updated.viewport(key));
    let scrolled =
        follow_caret && crate::jayess_scene_caret_follow::follow(&updated, &attached.interaction);
    if changed_views
        || scrolled
        || raster.attachment_changed() && (restore_immediate || clip.is_some())
    {
        paint_scene(raster.canvas(), &updated.frame, None, &attached.interaction);
    } else if let Some(clip) = clip {
        let clip = can_clip(&scene.frame, &updated.frame, clip).then_some(clip);
        paint_scene(raster.canvas(), &updated.frame, clip, &attached.interaction);
    }
    let attached = Rc::new(AttachedScene {
        model: updated,
        interaction: attached.interaction.clone(),
    });
    if !changed_views
        && !scrolled
        && clip.is_none()
        && !restore_immediate
        && raster.attachment_changed()
    {
        raster.replace_attachment(attached);
        return false;
    }
    raster.attach(attached);
    changed_views || scrolled || clip.is_some()
}

fn overlay_damage(scene: &Scene, overlay: Option<&Overlay>) -> Option<Rect> {
    let view = overlay?;
    if view.caret.is_none() && view.selection.is_empty() {
        return None;
    }
    scene
        .shape(view.target)
        .map(|shape| pixel_bounds(shape.bounds))
}

pub(crate) fn repaint_focus(
    surface: &RasterSurface,
    attached: &AttachedScene,
    before: Option<&Overlay>,
) -> bool {
    let after = attached.interaction.overlay();
    if before == after.as_ref() {
        return false;
    }
    let scene = &attached.model;
    let Some(clip) = overlay_damage(scene, before)
        .into_iter()
        .chain(overlay_damage(scene, after.as_ref()))
        .reduce(Rect::join2)
    else {
        return false;
    };
    let mut raster = surface.borrow_mut();
    let clip = (!raster.attachment_changed() && can_clip(&scene.frame, &scene.frame, clip))
        .then_some(clip);
    paint_scene(raster.canvas(), &scene.frame, clip, &attached.interaction);
    raster.attach(Rc::new(AttachedScene {
        model: attached.model.clone(),
        interaction: attached.interaction.clone(),
    }));
    true
}

pub(crate) fn repaint_scroll(
    surface: &RasterSurface,
    attached: &AttachedScene,
    change: Option<(PaneKey, Offset)>,
) {
    let mut raster = surface.borrow_mut();
    let copied = change.is_some_and(|(key, old)| {
        crate::jayess_scene_scroll_copy::try_copy(&mut raster, attached, key, old)
    });
    if !copied {
        paint_scene(
            raster.canvas(),
            &attached.model.frame,
            None,
            &attached.interaction,
        );
    }
    raster.attach(Rc::new(AttachedScene {
        model: attached.model.clone(),
        interaction: attached.interaction.clone(),
    }));
}

impl AttachedScene {
    pub(crate) fn positions(&self, surface: &RasterSurface) -> Vec<Placement> {
        let canvas = surface.borrow();
        let clip = Rect::from_wh(canvas.width() as f32, canvas.height() as f32);
        self.model
            .views()
            .positions(clip, &self.interaction.scroll.borrow())
    }
}
use crate::jayess_scene_image::{snapshot, ImageOptions};
