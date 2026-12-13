use crate::jayess_scene_control_focus::focus_text;
use crate::jayess_skia_raster::RasterSurface;
use crate::jayess_skia_scene::{repaint_focus, repaint_scroll, AttachedScene};
use std::rc::Rc;

pub(crate) fn focused(surface: RasterSurface) -> Option<Rc<str>> {
    let attached = surface.borrow().attachment::<AttachedScene>()?;
    let target = attached.interaction.control_focus.borrow().active();
    target
}

pub(crate) fn focus_element(surface: RasterSurface, id: Rc<str>) -> bool {
    let Some(attached) = surface.borrow().attachment::<AttachedScene>() else {
        return false;
    };
    let interaction = &attached.interaction;
    let mut events = Vec::new();
    if !interaction
        .control_focus
        .borrow_mut()
        .focus(&attached.model, id.clone(), &mut events)
    {
        return false;
    }
    if events.is_empty() {
        return true;
    }
    let before = interaction.overlay();
    *interaction.focus.borrow_mut() = focus_text(&attached.model, &id);
    if crate::jayess_scene_caret_follow::follow(&attached.model, interaction) {
        repaint_scroll(&surface, &attached, None);
    } else {
        repaint_focus(&surface, &attached, before.as_ref());
    }
    interaction.emit(&surface, &events, &attached.model.bindings);
    true
}
