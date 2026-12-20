use crate::jayess_window::WindowHandle;
use crate::jayess_window_renderer;
use std::{any::Any, collections::BTreeMap, rc::Rc, time::Duration};

pub(crate) trait ChildView: Any {
    fn place(&self, bounds: [u32; 4], visible: bool);
    fn detach(&self);
    fn ready_to_close(&self) -> bool {
        true
    }
    fn needs_idle_ticks(&self) -> bool {
        false
    }
}

#[derive(Default)]
pub(crate) struct Children {
    views: BTreeMap<Rc<str>, Rc<dyn ChildView>>,
}

impl Children {
    pub(crate) fn contains(&self, id: &str) -> bool {
        self.views.contains_key(id)
    }

    pub(crate) fn get(&self, id: &str) -> Option<Rc<dyn ChildView>> {
        self.views.get(id).cloned()
    }

    pub(crate) fn insert(&mut self, id: Rc<str>, view: Rc<dyn ChildView>) {
        self.views.insert(id, view);
    }

    pub(crate) fn remove(&mut self, id: &str) {
        self.views.remove(id);
    }

    pub(crate) fn wait(&self, timeout: Duration) -> Duration {
        if (cfg!(target_os = "linux") && !self.views.is_empty())
            || self.views.values().any(|child| child.needs_idle_ticks())
        {
            timeout.min(Duration::from_millis(16))
        } else {
            timeout
        }
    }
}

pub(crate) fn ready_to_close(handle: &WindowHandle) -> bool {
    let children: Vec<_> = handle.borrow().children.views.values().cloned().collect();
    children.iter().all(|child| child.ready_to_close())
}

impl Drop for Children {
    fn drop(&mut self) {
        for child in self.views.values() {
            child.detach();
        }
    }
}

pub(crate) fn place(handle: &WindowHandle) {
    let (children, size, panel, visible) = {
        let state = handle.borrow();
        let children = &state.children;
        if children.views.is_empty() {
            return;
        }
        let size = state.view.as_ref().map(|view| view.window.inner_size());
        let size = size.map_or([0, 0], |size| [size.width, size.height]);
        (
            children.views.iter().map(|(id, view)| (id.clone(), view.clone())).collect::<Vec<_>>(),
            [0, 0, size[0], size[1]],
            jayess_window_renderer::panel(&state, size[0], size[1]),
            state.visible && !state.closing,
        )
    };
    for (id, child) in children {
        child.place(if id.as_ref() == "page" { panel } else { size }, visible);
    }
}
