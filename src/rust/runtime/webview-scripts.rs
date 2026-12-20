use std::{cell::RefCell, rc::Rc};

pub(crate) type ScriptQueue = Rc<RefCell<Scripts>>;

#[derive(Default)]
pub(crate) struct Scripts {
    loaded: bool,
    pending: Vec<Rc<str>>,
}

impl Scripts {
    pub(crate) fn page_loaded(&mut self, loaded: bool) {
        self.loaded = loaded;
    }

    pub(crate) fn enqueue(&mut self, script: Rc<str>) {
        self.pending.push(script);
    }

    pub(crate) fn take_ready(&mut self) -> Vec<Rc<str>> {
        if self.loaded {
            std::mem::take(&mut self.pending)
        } else {
            Vec::new()
        }
    }
}
