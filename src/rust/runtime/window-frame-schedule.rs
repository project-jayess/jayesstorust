use crate::jayess_window::WindowHandle;
use std::{cell::Cell, collections::VecDeque, rc::Rc};

type Callback = Rc<dyn Fn(WindowHandle)>;
type Entry = (f64, Callback);

thread_local! {
    static NEXT_ID: Cell<u64> = const { Cell::new(1) };
}

#[derive(Default)]
pub(crate) struct Frames {
    pending: VecDeque<Entry>,
    ready: VecDeque<Entry>,
}

impl Frames {
    pub(crate) fn pending(&self) -> bool {
        !self.pending.is_empty()
    }

    pub(crate) fn stage(&mut self) {
        self.ready = std::mem::take(&mut self.pending);
    }

    pub(crate) fn next(&mut self) -> Option<Callback> {
        self.ready.pop_front().map(|(_, callback)| callback)
    }

    pub(crate) fn release_ready(&mut self) {
        self.ready.clear();
    }
}

pub(crate) fn request_frame(handle: WindowHandle, callback: Callback) -> f64 {
    let mut state = handle.borrow_mut();
    if state.closing {
        return 0.0;
    }
    let id = NEXT_ID.with(|next| {
        let id = next.get();
        assert!(id < (1 << 53), "window frame handle space exhausted");
        next.set(id + 1);
        id as f64
    });
    state.frames.pending.push_back((id, callback));
    id
}

pub(crate) fn cancel_frame(handle: WindowHandle, id: f64) -> bool {
    let mut state = handle.borrow_mut();
    let frames = &mut state.frames;
    for queue in [&mut frames.pending, &mut frames.ready] {
        if let Some(index) = queue.iter().position(|(registered, _)| *registered == id) {
            queue.remove(index);
            return true;
        }
    }
    false
}
