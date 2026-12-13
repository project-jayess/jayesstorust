use crate::jayess_scene_input::Input;
use crate::jayess_scene_interaction::{event, Event};
use crate::jayess_skia_scene::AttachedScene;

pub(crate) fn collect(attached: &AttachedScene, input: &Input, events: &mut Vec<Event>) {
    let (target, property, kind) = match input.kind.as_ref() {
        "mouseMove" if input.point().is_some() => (
            attached.interaction.pointer.borrow().pressed(),
            "onDrag",
            "drag",
        ),
        "keyDown" if !input.composing && !input.shortcut && input.key.as_deref() != Some("tab") => {
            (
                attached.interaction.control_focus.borrow().active(),
                "onKeyDown",
                "keydown",
            )
        }
        _ => return,
    };
    let Some(id) = target else { return };
    if !attached.model.accepts_activation(&id)
        || !attached
            .model
            .bindings
            .iter()
            .any(|binding| binding.has(&id, property))
    {
        return;
    }
    let record = event(
        kind,
        id,
        (input.x, input.y),
        input.button.clone(),
        kind == "drag",
    );
    record.borrow_mut().6 = input.key.clone();
    events.push(record);
}
