use crate::jayess_skia_raster::RasterSurface;
use crate::jayess_skia_scene::{apply, AttachedScene, Scene};
use crate::jayess_xml_tree::Element;
use std::{cell::RefCell, rc::Rc};

type Edit = Rc<RefCell<(Rc<str>, Rc<str>, Rc<str>)>>;

pub(crate) fn set_attribute(
    surface: RasterSurface,
    id: Rc<str>,
    name: Rc<str>,
    value: Rc<str>,
) -> bool {
    set(surface, &id, [(&*name, &*value)], false)
}

pub(crate) fn set_attributes(
    surface: RasterSurface,
    id: Rc<str>,
    fields: Vec<(&str, Rc<str>)>,
) -> bool {
    set(
        surface,
        &id,
        fields.iter().map(|(name, value)| (*name, value.as_ref())),
        false,
    )
}

pub(crate) fn edit_text(surface: RasterSurface, id: &str, value: &str) -> bool {
    set(surface, id, [("text", value)], true)
}

pub(crate) fn patch(surface: RasterSurface, edits: Rc<Vec<Edit>>) -> bool {
    if edits.is_empty() {
        return false;
    }
    update(surface, false, |scene, elements| {
        edits.iter().all(|edit| {
            let edit = edit.borrow();
            scene
                .ids
                .get(edit.0.as_ref())
                .is_some_and(|&index| write(&mut elements[index], &edit.1, &edit.2))
        })
    })
}

fn set<'a>(
    surface: RasterSurface,
    id: &str,
    fields: impl IntoIterator<Item = (&'a str, &'a str)>,
    follow_caret: bool,
) -> bool {
    update(surface, follow_caret, |scene, elements| {
        scene.ids.get(id).is_some_and(|&index| {
            fields
                .into_iter()
                .all(|(name, value)| write(&mut elements[index], name, value))
        })
    })
}

fn write(element: &mut Element, name: &str, value: &str) -> bool {
    if name == "id" {
        return false;
    }
    element.attributes.insert(name.into(), value.into());
    true
}

fn update(
    surface: RasterSurface,
    follow_caret: bool,
    edit: impl FnOnce(&Scene, &mut [Element]) -> bool,
) -> bool {
    let Some(attached) = surface.borrow().attachment::<AttachedScene>() else {
        return false;
    };
    let scene = &attached.model;
    let mut elements = scene.elements.clone();
    if !edit(scene, &mut elements) {
        return false;
    }
    let Ok(updated) = Scene::prepare(
        elements,
        scene.images.clone(),
        scene.elapsed,
        scene.bindings.clone(),
    ) else {
        return false;
    };
    apply(surface, &attached, updated, true, follow_caret);
    true
}
