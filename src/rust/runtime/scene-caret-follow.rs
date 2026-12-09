use crate::jayess_scene_interaction::Interaction;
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
    let mut rect = layout.caret_rect(focus.value.caret);
    let mut scroll = interaction.scroll.borrow_mut();
    let panes = std::iter::once((PaneKey::Text(focus.target), viewport)).chain(
        scene
            .views()
            .ancestors(focus.target.slot)
            .filter_map(|slot| {
                let key = PaneKey::Group(slot);
                scene.viewport(key).map(|view| (key, view))
            }),
    );
    let mut changed = false;
    for (key, view) in panes {
        let offset = view.follow(scroll.get(key, &view), rect);
        changed |= scroll.change(key, &view, offset);
        rect.offset((-offset[0], -offset[1]));
        rect = view.clip(rect);
        if rect.is_empty() {
            break;
        }
    }
    changed
}
