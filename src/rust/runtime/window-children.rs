use crate::jayess_skia_raster::RasterSurface;
use crate::jayess_window::WindowHandle;
use std::{collections::BTreeMap, rc::Rc, time::Duration};

pub(crate) trait ChildView {
    fn place(&self, scene: Option<&RasterSurface>, size: [u32; 2]);
    fn detach(&self);
}

#[derive(Default)]
pub(crate) struct Children {
    views: BTreeMap<Rc<str>, Rc<dyn ChildView>>,
    scene: Option<RasterSurface>,
}

impl Children {
    pub(crate) fn contains(&self, id: &str) -> bool {
        self.views.contains_key(id)
    }

    pub(crate) fn insert(&mut self, id: Rc<str>, view: Rc<dyn ChildView>) {
        self.views.insert(id, view);
    }

    pub(crate) fn remove(&mut self, id: &str) {
        self.views.remove(id);
        if self.views.is_empty() {
            self.scene = None;
        }
    }

    pub(crate) fn present(&mut self, source: &RasterSurface) {
        if !self.views.is_empty() {
            self.scene = Some(source.clone());
        }
    }

    pub(crate) fn wait(&self, timeout: Duration) -> Duration {
        if cfg!(target_os = "linux") && !self.views.is_empty() {
            timeout.min(Duration::from_millis(16))
        } else {
            timeout
        }
    }
}

impl Drop for Children {
    fn drop(&mut self) {
        for child in self.views.values() {
            child.detach();
        }
    }
}

pub(crate) fn place(handle: &WindowHandle) {
    let (children, scene, size) = {
        let state = handle.borrow();
        let children = &state.children;
        if children.views.is_empty() {
            return;
        }
        let size = state.view.as_ref().map(|view| view.window.inner_size());
        let scene = (state.visible && !state.closing)
            .then(|| children.scene.clone())
            .flatten();
        let size = size.map_or([0, 0], |size| [size.width, size.height]);
        (
            children.views.values().cloned().collect::<Vec<_>>(),
            scene,
            size,
        )
    };
    for child in children {
        child.place(scene.as_ref(), size);
    }
}
