use crate::jayess_scene_model::{normalize, SceneFrame};
use crate::jayess_scene_paint::{can_clip, damage, paint_scene};
use crate::jayess_skia_raster::{create_canvas, RasterSurface};
use crate::jayess_xml_tree::{parse_elements, Element};
use std::{any::Any, collections::BTreeMap, rc::Rc};

type SceneHandle = Rc<Scene>;

pub(crate) struct Scene {
    elements: Vec<Element>,
    ids: BTreeMap<String, usize>,
    frame: SceneFrame,
    images: Rc<Images>,
    elapsed: u64,
}

fn prepare(
    elements: Vec<Element>,
    mut images: Rc<Images>,
    elapsed: u64,
) -> Result<SceneHandle, String> {
    let frame = normalize(&elements, &mut images, elapsed)?;
    let ids = elements
        .iter()
        .enumerate()
        .filter_map(|(index, element)| element.attributes.get("id").map(|id| (id.clone(), index)))
        .collect();
    Ok(Rc::new(Scene {
        elements,
        ids,
        frame,
        images,
        elapsed,
    }))
}

pub(crate) fn parse_scene(xml: Rc<str>) -> Rc<dyn Any> {
    parse_scene_with_images(xml, (Vec::new(),))
}

pub(crate) fn parse_scene_with_images(xml: Rc<str>, options: ImageOptions<'_>) -> Rc<dyn Any> {
    parse(xml, options)
}

fn parse(xml: Rc<str>, options: ImageOptions<'_>) -> SceneHandle {
    parse_elements(&xml)
        .and_then(|elements| prepare(elements, Rc::new(snapshot(options)), 0))
        .unwrap_or_else(|error| panic!("Jayess XML scene: {error}"))
}

pub(crate) fn render_scene(xml: Rc<str>) -> RasterSurface {
    render_scene_with_images(xml, (Vec::new(),))
}

pub(crate) fn render_scene_with_images(xml: Rc<str>, options: ImageOptions<'_>) -> RasterSurface {
    let scene = parse(xml, options);
    let surface = create_canvas(f64::from(scene.frame.width), f64::from(scene.frame.height));
    draw(surface, scene)
}

pub(crate) fn draw_scene(surface: RasterSurface, scene: Rc<dyn Any>) -> RasterSurface {
    draw(surface, scene.downcast::<Scene>().expect("invalid Jayess scene handle"))
}

fn draw(surface: RasterSurface, scene: SceneHandle) -> RasterSurface {
    {
        let mut raster = surface.borrow_mut();
        paint_scene(raster.canvas(), &scene.frame, None);
        raster.attach(scene);
    }
    surface
}

pub(crate) fn set_attribute(
    surface: RasterSurface,
    id: Rc<str>,
    name: Rc<str>,
    value: Rc<str>,
) -> bool {
    update(surface, &id, [(&*name, &*value)])
}

pub(crate) fn set_attributes(
    surface: RasterSurface,
    id: Rc<str>,
    fields: Vec<(&str, Rc<str>)>,
) -> bool {
    update(
        surface,
        &id,
        fields.iter().map(|(name, value)| (*name, value.as_ref())),
    )
}

fn update<'a>(
    surface: RasterSurface,
    id: &str,
    changes: impl IntoIterator<Item = (&'a str, &'a str)>,
) -> bool {
    let Some(scene) = surface.borrow().attachment::<Scene>() else {
        return false;
    };
    let Some(&index) = scene.ids.get(id) else {
        return false;
    };
    let mut elements = scene.elements.clone();
    for (name, value) in changes {
        if name == "id" {
            return false;
        }
        elements[index].attributes.insert(name.into(), value.into());
    }
    let Ok(updated) = prepare(elements, scene.images.clone(), scene.elapsed) else {
        return false;
    };
    apply(surface, &scene, updated, true);
    true
}

pub(crate) fn tick_animations(surface: RasterSurface, millis: f64) -> bool {
    if !millis.is_finite() || millis < 1.0 {
        return false;
    }
    let Some(scene) = surface.borrow().attachment::<Scene>() else {
        return false;
    };
    if !scene.images.has_animations() {
        return false;
    }
    let elapsed = scene.elapsed.saturating_add(millis as u64);
    let Ok(updated) = prepare(scene.elements.clone(), scene.images.clone(), elapsed) else {
        return false;
    };
    apply(surface, &scene, updated, false)
}

fn apply(
    surface: RasterSurface,
    scene: &Scene,
    updated: SceneHandle,
    restore_immediate: bool,
) -> bool {
    let mut raster = surface.borrow_mut();
    let clip = damage(&scene.frame, &updated.frame);
    if raster.attachment_changed() && (restore_immediate || clip.is_some()) {
        paint_scene(raster.canvas(), &updated.frame, None);
    } else if let Some(clip) = clip {
        let clip = can_clip(&scene.frame, &updated.frame, clip).then_some(clip);
        paint_scene(raster.canvas(), &updated.frame, clip);
    }
    if clip.is_none() && !restore_immediate && raster.attachment_changed() {
        raster.replace_attachment(updated);
        return false;
    }
    raster.attach(updated);
    clip.is_some()
}
use crate::jayess_scene_image::{snapshot, ImageOptions, Images};
