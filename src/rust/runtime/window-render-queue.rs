use crate::jayess_skia_raster::RasterSurface;
use crate::jayess_window::WindowHandle;
use skia_safe::Image;
use std::{cell::RefCell, rc::Rc};

#[derive(Default)]
pub(crate) struct RenderQueue {
    pending: Option<RasterSurface>,
    frame: Option<Image>,
    fresh: bool,
    count: u64,
    reused: u64,
}

impl RenderQueue {
    pub(crate) fn schedule(&mut self, surface: RasterSurface) {
        self.pending = Some(surface);
    }

    pub(crate) fn present(&mut self, surface: RasterSurface) {
        self.pending = None;
        self.frame = Some(surface.borrow_mut().snapshot());
        self.fresh = true;
    }

    pub(crate) fn frame(&mut self) -> Option<&Image> {
        if let Some(surface) = self.pending.take() {
            self.present(surface);
        }
        self.frame.as_ref()
    }

    pub(crate) fn presented(&mut self) {
        self.count = self.count.saturating_add(1);
        if !std::mem::take(&mut self.fresh) {
            self.reused = self.reused.saturating_add(1);
        }
    }

    pub(crate) fn release(&mut self) {
        self.pending = None;
        self.frame = None;
        self.fresh = false;
    }
}

pub(crate) fn stats(handle: WindowHandle) -> Rc<RefCell<(f64, f64)>> {
    let state = handle.borrow();
    Rc::new(RefCell::new((
        state.render_queue.count as f64,
        state.render_queue.reused as f64,
    )))
}
