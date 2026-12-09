use crate::jayess_scene_input::{Input, InputFields};
use crate::jayess_scene_interaction::Event;
use crate::jayess_scene_query::hit_id;
use crate::jayess_skia_raster::RasterSurface;
use crate::jayess_skia_scene::AttachedScene;
use std::rc::Rc;

pub(crate) fn dispatch(surface: RasterSurface, fields: InputFields) -> Rc<Vec<Event>> {
    let Some(attached) = surface.borrow().attachment::<AttachedScene>() else {
        return Rc::new(Vec::new());
    };
    let interaction = &attached.interaction;
    if interaction.dispatching() {
        return Rc::new(Vec::new());
    }
    let input = Input::from(fields);
    let positions = attached.positions(&surface);
    let mut events = Vec::new();
    if crate::jayess_scene_scroll_input::dispatch(
        &surface,
        &attached,
        &input,
        &positions,
        &mut events,
    ) {
        interaction.emit(&surface, &events);
        return Rc::new(events);
    }
    let target = match input.kind.as_ref() {
        "mouseMove" | "mouseDown" | "mouseUp" => input
            .point()
            .and_then(|point| hit_id(&attached.model, point, &positions)),
        _ => None,
    };
    events.extend(
        interaction
            .pointer
            .borrow_mut()
            .update(&input, target.clone()),
    );
    crate::jayess_scene_text_edit::dispatch(
        &surface,
        &attached,
        &input,
        &positions,
        target.as_ref(),
        &mut events,
    );
    interaction.emit(&surface, &events);
    Rc::new(events)
}
