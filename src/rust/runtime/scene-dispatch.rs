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
        interaction.emit(&surface, &events, &attached.model.bindings);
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
    let navigation = interaction.control_focus.borrow_mut()
        .update(&attached.model, &input, target.as_ref(), &mut events);
    crate::jayess_scene_control_events::collect(&attached, &input, &mut events);
    events.retain(|event| {
        let fields = event.borrow();
        fields.0.as_ref() != "click" || attached.model.accepts_activation(&fields.1)
    });
    crate::jayess_scene_text_edit::dispatch(
        &surface,
        &attached,
        &input,
        &positions,
        navigation.as_ref().or(target.as_ref()),
        &mut events,
    );
    interaction.emit(&surface, &events, &attached.model.bindings);
    Rc::new(events)
}
