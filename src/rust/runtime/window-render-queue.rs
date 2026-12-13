use crate::jayess_raster_frames as raster_frames;
use crate::jayess_skia_raster::RasterSurface;
use crate::jayess_window::WindowHandle;
use skia_safe::Image;
use std::{cell::RefCell, rc::Rc, time::Instant};

#[derive(Default)]
pub(crate) struct RenderQueue {
    pending: Option<RasterSurface>,
    updating: Option<RasterSurface>,
    frame: Option<Image>,
    updates: u64,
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
        let (snapshot, scheduled, updates) = {
            let mut raster = surface.borrow_mut();
            (
                raster.snapshot(),
                raster.frames.deadline().is_some(),
                raster.frames.updates(),
            )
        };
        self.frame = Some(snapshot);
        self.updating = scheduled.then_some(surface);
        self.updates = updates;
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
        self.updating = None;
        self.frame = None;
        self.fresh = false;
    }

    fn update_source(&self) -> Option<&RasterSurface> {
        self.pending.as_ref().or(self.updating.as_ref())
    }
}

pub(crate) fn deadline(handle: &WindowHandle) -> Option<Instant> {
    let state = handle.borrow();
    if state.closing || !state.visible {
        return None;
    }
    let surface = state.render_queue.update_source()?.borrow();
    surface.frames.deadline()
}

pub(crate) fn tick(handle: &WindowHandle, now: Instant) {
    let surface = {
        let state = handle.borrow();
        if state.closing || !state.visible {
            return;
        }
        state.render_queue.update_source().cloned()
    };
    let Some(surface) = surface else { return };
    raster_frames::update(&surface, now);
    let mut state = handle.borrow_mut();
    let queue = &mut state.render_queue;
    if !queue
        .update_source()
        .is_some_and(|current| Rc::ptr_eq(current, &surface))
    {
        return;
    }
    let raster = surface.borrow();
    let changed = queue.updates != raster.frames.updates();
    if raster.frames.deadline().is_none() {
        queue.updating = None;
    }
    if changed {
        drop(raster);
        drop(state);
        crate::jayess_window::request_render(handle.clone(), surface);
    }
}

pub(crate) fn stats(handle: WindowHandle) -> Rc<RefCell<(f64, f64)>> {
    let state = handle.borrow();
    Rc::new(RefCell::new((
        state.render_queue.count as f64,
        state.render_queue.reused as f64,
    )))
}
