use crate::jayess_skia_raster::RasterSurface;
use crate::jayess_skia_scene::{apply, AttachedScene, Scene};
use std::rc::Rc;

pub(crate) fn set_scene_image(surface: RasterSurface, key: Rc<str>, image: RasterSurface) -> bool {
    let Some(attached) = surface.borrow().attachment::<AttachedScene>() else { return false; };
    let scene = &attached.model;
    let mut images = scene.images.clone();
    if !Rc::make_mut(&mut images).replace_raster(&key, &image) { return false; }
    let Ok(updated) = Scene::prepare(scene.elements.clone(), images, scene.elapsed, scene.bindings.clone()) else {
        return false;
    };
    apply(surface, &attached, updated, true, false)
}
