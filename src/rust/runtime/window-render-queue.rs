use crate::jayess_window::WindowHandle;
use crate::jayess_window_pixels::{Picture, Pixels};
use std::{cell::RefCell, io, rc::Rc};

#[derive(Default)]
pub(crate) struct RenderQueue {
    pending: Option<Pixels>,
    picture: Option<Rc<Picture>>,
    fresh: bool,
    count: u64,
    reused: u64,
}

impl RenderQueue {
    pub(crate) fn schedule(&mut self, source: Pixels) {
        self.pending = Some(source);
    }

    pub(crate) fn present(&mut self, source: Pixels) -> io::Result<()> {
        self.picture = Some(source.snapshot()?);
        self.pending = None;
        self.fresh = true;
        Ok(())
    }

    pub(crate) fn frame(&mut self) -> io::Result<Option<Rc<Picture>>> {
        if let Some(source) = self.pending.take() {
            self.present(source)?;
        }
        Ok(self.picture.clone())
    }

    pub(crate) fn presented(&mut self) {
        self.count = self.count.saturating_add(1);
        if !std::mem::take(&mut self.fresh) {
            self.reused = self.reused.saturating_add(1);
        }
    }

    pub(crate) fn release(&mut self) {
        self.pending = None;
        self.picture = None;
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
