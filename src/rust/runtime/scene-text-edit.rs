use crate::jayess_scene_input::Input;
use crate::jayess_scene_interaction::{event, Event};
use crate::jayess_scene_scroll_state::{PaneKey, ScrollState};
use crate::jayess_scene_text_focus::{Focus, Target};
use crate::jayess_scene_views::Placement;
use crate::jayess_skia_raster::RasterSurface;
use crate::jayess_skia_scene::{edit_text, repaint_focus, repaint_scroll, AttachedScene, Scene};
use skia_safe::{Contains, Point};
use std::{ops::Range, rc::Rc};

type Selection = (Rc<str>, Range<usize>, Rc<str>);

pub(crate) fn dispatch(
    surface: &RasterSurface,
    attached: &AttachedScene,
    input: &Input,
    positions: &[Placement],
    target: Option<&Rc<str>>,
    events: &mut Vec<Event>,
) {
    let kind = input.kind.as_ref();
    if !matches!(
        kind,
        "mouseDown"
            | "mouseMove"
            | "mouseUp"
            | "mouseLeave"
            | "blur"
            | "close"
            | "keyDown"
            | "textInput"
    ) {
        return;
    }
    let before = attached.interaction.overlay();
    let (old_id, before_selection, after_id, after_selection, changed_text) = {
        let mut focus = attached.interaction.focus.borrow_mut();
        let old_id = focus.as_ref().map(|active| active.id.clone());
        let before_selection = selection(focus.as_ref());
        let previous_text = focus.as_ref().map(|active| active.value.text.clone());
        update(
            &attached.model,
            &mut focus,
            &attached.interaction.scroll.borrow(),
            positions,
            input,
            target,
        );
        let changed_text = match (kind, focus.as_ref()) {
            ("keyDown" | "textInput", Some(active))
                if previous_text.as_ref() != Some(&active.value.text) =>
            {
                Some((active.id.clone(), active.value.text.clone()))
            }
            _ => None,
        };
        (
            old_id,
            before_selection,
            focus.as_ref().map(|active| active.id.clone()),
            selection(focus.as_ref()),
            changed_text,
        )
    };
    let mut emit = |name, id| {
        events.push(event(
            name,
            id,
            (input.x, input.y),
            input.button.clone(),
            false,
        ))
    };
    if let Some(active) = attached.interaction.focus.borrow().as_ref() {
        if active.submits(input) {
            emit("submit", active.id.clone());
        }
        if let Some(command) = active.clipboard_command(input) {
            emit(command, active.id.clone());
        }
    }
    if let Some((id, text)) = changed_text {
        if edit_text(surface.clone(), &id, &text) {
            emit("textinput", id);
        }
    } else {
        let moved = before != attached.interaction.overlay();
        let scrolled = moved
            && crate::jayess_scene_caret_follow::follow(&attached.model, &attached.interaction);
        let repainted = if scrolled {
            repaint_scroll(surface, attached, None);
            true
        } else {
            repaint_focus(surface, attached, before.as_ref())
        };
        if repainted {
            if let Some(id) = after_id.or(old_id) {
                emit("textcursor", id);
            }
        }
    }
    if !same_selection(before_selection.as_ref(), after_selection.as_ref()) {
        if let Some((id, _, _)) = before_selection {
            if after_selection
                .as_ref()
                .is_none_or(|(next, _, _)| id != *next)
            {
                emit("textselect", id);
            }
        }
        if let Some((id, _, _)) = after_selection {
            emit("textselect", id);
        }
    }
}

fn update(
    scene: &Scene,
    focus: &mut Option<Focus>,
    scroll: &ScrollState,
    positions: &[Placement],
    input: &Input,
    target: Option<&Rc<str>>,
) {
    let kind = input.kind.as_ref();
    let left = input.button.as_deref() == Some("left");
    if kind == "mouseDown" && left {
        if let Some(active) = focus.as_mut() {
            if target.and_then(|id| scene.focus_owner(id)) == Some(active.id.as_ref()) {
                active.dragging = false;
                return;
            }
        }
        *focus = input.point().zip(target.filter(|id| scene.accepts_activation(id))).and_then(|(point, id)| {
            focus_at(
                scene,
                focus.take(),
                scroll,
                positions,
                id,
                point,
                input.shift,
            )
        });
        return;
    }
    if kind == "keyDown" && input.key.as_deref() == Some("tab") {
        if let Some(id) = target {
            *focus = crate::jayess_scene_control_focus::focus_text(scene, id);
        }
        return;
    }
    if matches!(kind, "blur" | "close") {
        *focus = None;
        return;
    }
    let Some(active) = focus.as_mut() else { return };
    let Some(shape) = scene.shape(active.target) else {
        return;
    };
    let Some(text) = shape.text() else { return };
    match kind {
        "textInput" => {
            if let Some(text) = input.text.as_deref() {
                active.commit(text);
            }
        }
        "keyDown" if !input.composing => {
            if let Some((_, layout)) = text.view(shape.bounds) {
                active.key(input, &layout);
            }
        }
        "mouseMove" | "mouseUp" if active.dragging && (kind == "mouseMove" || left) => {
            if let Some(((viewport, layout), point)) = text.view(shape.bounds).zip(input.point()) {
                let point = positions[active.target.slot].local(point);
                let [x, y] = scroll.get(PaneKey::Text(active.target), &viewport);
                active.move_to(layout.hit(Point::new(point.x + x, point.y + y)), true);
            }
            active.dragging = kind == "mouseMove";
        }
        "mouseLeave" => active.dragging = false,
        _ => {}
    }
}

fn focus_at(
    scene: &Scene,
    previous: Option<Focus>,
    scroll: &ScrollState,
    positions: &[Placement],
    id: &Rc<str>,
    point: Point,
    extend: bool,
) -> Option<Focus> {
    let (slot, shapes) = scene.slot(id)?;
    let point = positions[slot].local(point);
    shapes
        .iter()
        .enumerate()
        .rev()
        .find_map(|(copy, shape)| {
            let text = shape.text()?;
            if !(text.options.editable || text.options.selectable) {
                return None;
            }
            let (viewport, layout) = text.view(shape.bounds)?;
            let inside_field = text.options.editable && shape.bounds.contains(point);
            if !inside_field && !layout.viewport.contains(point) {
                return None;
            }
            let target = Target { slot, copy };
            let [x, y] = scroll.get(PaneKey::Text(target), &viewport);
            Some((
                target,
                text,
                layout.hit(Point::new(point.x + x, point.y + y)),
            ))
        })
        .map(|(target, text, caret)| {
            if let Some(mut active) = previous.filter(|active| active.target == target) {
                active.move_to(caret, extend);
                active.dragging = text.options.selectable;
                active
            } else {
                Focus::new(
                    target,
                    id.clone(),
                    text.content.clone(),
                    caret,
                    &text.options,
                )
            }
        })
}

fn selection(focus: Option<&Focus>) -> Option<Selection> {
    let focus = focus?;
    let range = focus.selection();
    (!range.is_empty()).then(|| (focus.id.clone(), range, focus.value.text.clone()))
}

fn same_selection(before: Option<&Selection>, after: Option<&Selection>) -> bool {
    match (before, after) {
        (Some((a, old, text)), Some((b, new, updated))) => {
            a == b && old == new && text[old.clone()] == updated[new.clone()]
        }
        (None, None) => true,
        _ => false,
    }
}

pub(crate) fn selected_text(surface: RasterSurface) -> Option<Rc<str>> {
    let attached = surface.borrow().attachment::<AttachedScene>()?;
    let focus = attached.interaction.focus.borrow();
    let (_, range, text) = selection(focus.as_ref().filter(|active| !active.masked))?;
    Some(Rc::from(&text[range]))
}

pub(crate) fn text_value(surface: RasterSurface, id: Rc<str>) -> Option<Rc<str>> {
    let attached = surface.borrow().attachment::<AttachedScene>()?;
    let (_, shapes) = attached.model.slot(&id)?;
    shapes.iter().find_map(|shape| shape.text().map(|text| text.content.clone()))
}

pub(crate) fn replace_selection(surface: RasterSurface, value: Rc<str>) -> bool {
    replace_focused(surface, |active| active.replace_selection(&value))
}

pub(crate) fn replace_text_value(surface: RasterSurface, id: Rc<str>, value: Rc<str>) -> bool {
    replace_focused(surface, |active| active.id == id && active.replace_value(&value))
}

fn replace_focused(surface: RasterSurface, replace: impl FnOnce(&mut Focus) -> bool) -> bool {
    let Some(attached) = surface.borrow().attachment::<AttachedScene>() else { return false };
    let change = {
        let mut focus = attached.interaction.focus.borrow_mut();
        focus.as_mut().and_then(|active| {
            replace(active).then(|| (active.id.clone(), active.value.text.clone()))
        })
    };
    change.is_some_and(|(id, text)| edit_text(surface, &id, &text))
}

pub(crate) fn tick_text_cursor(surface: RasterSurface) -> bool {
    let Some(attached) = surface.borrow().attachment::<AttachedScene>() else {
        return false;
    };
    let before = attached.interaction.overlay();
    let changed = attached
        .interaction
        .focus
        .borrow_mut()
        .as_mut()
        .is_some_and(Focus::tick);
    changed && repaint_focus(&surface, &attached, before.as_ref())
}
