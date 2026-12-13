use crate::jayess_scene_interaction::Interaction;
use crate::jayess_scene_reveal;
use crate::jayess_scene_scroll_state::PaneKey;
use crate::jayess_skia_scene::Scene;

pub(crate) fn follow(scene: &Scene, interaction: &Interaction) -> bool {
    let focus = interaction.focus.borrow();
    let Some(focus) = focus.as_ref() else {
        return false;
    };
    let Some(shape) = scene.shape(focus.target) else {
        return false;
    };
    let Some(text) = shape.text().filter(|text| text.options.editable) else {
        return false;
    };
    let Some((viewport, layout)) = text.view(shape.bounds) else {
        return false;
    };
    let panes = std::iter::once((PaneKey::Text(focus.target), viewport))
        .chain(jayess_scene_reveal::panes(scene, focus.target.slot));
    jayess_scene_reveal::follow(interaction, layout.caret_rect(focus.value.caret), panes)
}
