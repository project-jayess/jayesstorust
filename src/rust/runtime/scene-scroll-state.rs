use crate::jayess_scene_text_focus::Target;
use crate::jayess_scene_viewport::{Offset, Viewport};
use std::collections::BTreeMap;

#[derive(Clone, Copy, PartialEq, Eq, PartialOrd, Ord)]
pub(crate) enum PaneKey {
    Group(usize),
    Text(Target),
}

#[derive(Clone, Copy)]
pub(crate) struct Drag {
    pub(crate) key: PaneKey,
    pub(crate) axis: usize,
    pub(crate) grab: f32,
}

#[derive(Default)]
pub(crate) struct ScrollState {
    positions: BTreeMap<PaneKey, Offset>,
    pub(crate) drag: Option<Drag>,
}

impl ScrollState {
    pub(crate) fn raw(&self, key: PaneKey) -> Offset {
        self.positions.get(&key).copied().unwrap_or_default()
    }

    pub(crate) fn get(&self, key: PaneKey, view: &Viewport) -> Offset {
        view.clamp(self.raw(key))
    }

    pub(crate) fn change(&mut self, key: PaneKey, view: &Viewport, offset: Offset) -> bool {
        let offset = view.clamp(offset);
        if offset == self.get(key, view) {
            return false;
        }
        if offset == [0.0; 2] {
            self.positions.remove(&key);
        } else {
            self.positions.insert(key, offset);
        }
        true
    }

    pub(crate) fn reconcile(&mut self, viewport: impl Fn(PaneKey) -> Option<Viewport>) {
        self.positions.retain(|key, offset| {
            if let Some(view) = viewport(*key) {
                *offset = view.clamp(*offset);
                *offset != [0.0; 2]
            } else {
                false
            }
        });
        if self.drag.is_some_and(|drag| viewport(drag.key).is_none()) {
            self.drag = None;
        }
    }
}
