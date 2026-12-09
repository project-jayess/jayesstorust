use std::{
    cell::RefCell,
    collections::BTreeSet,
    rc::Rc,
    sync::Mutex,
    thread::{self, ThreadId},
};

unsafe extern "C" {
    fn jayess_sg_setup() -> i32;
    fn jayess_sg_backend_is_dummy() -> i32;
    fn jayess_sg_make_buffer(size: u32) -> u32;
    fn jayess_sg_buffer_valid(id: u32) -> i32;
    fn jayess_sg_destroy_buffer(id: u32);
    fn jayess_sg_begin_pass(width: i32, height: i32);
    fn sg_end_pass();
    fn sg_commit();
    fn sg_shutdown();
}

struct State {
    owner: Option<ThreadId>,
    pass: bool,
    buffers: BTreeSet<u32>,
}

static STATE: Mutex<State> = Mutex::new(State {
    owner: None,
    pass: false,
    buffers: BTreeSet::new(),
});

fn fail(reason: &str) -> ! {
    std::panic::resume_unwind(Box::new(("jayess:throw", format!("sokol/raw: {reason}"))))
}

fn integer(value: f64, min: u32, max: u32) -> u32 {
    if !value.is_finite()
        || value.fract() != 0.0
        || value < f64::from(min)
        || value > f64::from(max)
    {
        fail("expected an integer within the SDK range");
    }
    value as u32
}

fn active<T>(call: impl FnOnce(&mut State) -> T) -> T {
    let mut state = STATE.lock().unwrap_or_else(|error| error.into_inner());
    // Sokol-gfx owns global state. Access stays on the thread that initialized it.
    if state.owner != Some(thread::current().id()) {
        fail("the current thread has no initialized SDK");
    }
    call(&mut state)
}

pub(crate) fn setup() {
    let mut state = STATE.lock().unwrap_or_else(|error| error.into_inner());
    if state.owner.is_some() {
        fail("the SDK is already initialized");
    }
    if unsafe { jayess_sg_setup() } == 0 {
        fail("sg_setup failed");
    }
    state.owner = Some(thread::current().id());
}

pub(crate) fn backend() -> Rc<str> {
    active(|_| {
        if unsafe { jayess_sg_backend_is_dummy() } == 0 {
            fail("unexpected compiled backend");
        }
        Rc::from("dummy")
    })
}

pub(crate) fn make_buffer(size: f64) -> f64 {
    let size = integer(size, 1, 64 * 1024 * 1024);
    active(|state| {
        let id = unsafe { jayess_sg_make_buffer(size) };
        if id == 0 || unsafe { jayess_sg_buffer_valid(id) } == 0 {
            fail("sg_make_buffer failed");
        }
        state.buffers.insert(id);
        f64::from(id)
    })
}

pub(crate) fn buffer_valid(id: f64) -> bool {
    let id = integer(id, 1, u32::MAX);
    active(|state| state.buffers.contains(&id) && unsafe { jayess_sg_buffer_valid(id) != 0 })
}

pub(crate) fn destroy_buffer(id: f64) {
    let id = integer(id, 1, u32::MAX);
    active(|state| {
        if !state.buffers.remove(&id) {
            fail("invalid buffer");
        }
        unsafe { jayess_sg_destroy_buffer(id) };
    });
}

pub(crate) fn begin_pass((width, height): (f64, f64)) {
    let width = integer(width, 1, i32::MAX as u32) as i32;
    let height = integer(height, 1, i32::MAX as u32) as i32;
    active(|state| {
        if state.pass {
            fail("a pass is already open");
        }
        unsafe { jayess_sg_begin_pass(width, height) };
        state.pass = true;
    });
}

pub(crate) fn end_pass() {
    active(|state| {
        if !state.pass {
            fail("no pass is open");
        }
        unsafe { sg_end_pass() };
        state.pass = false;
    });
}

pub(crate) fn commit() {
    active(|state| {
        if state.pass {
            fail("end the pass before submitting");
        }
        unsafe { sg_commit() };
    });
}

pub(crate) fn shutdown() {
    active(|state| {
        if state.pass {
            fail("end the pass before shutting down");
        }
        unsafe { sg_shutdown() };
        state.buffers.clear();
        state.owner = None;
    });
}

pub(crate) fn info() -> Rc<RefCell<(Rc<str>, Rc<str>)>> {
    Rc::new(RefCell::new((
        Rc::from("eed75175c077f83893786d27bd9b24567c0d79b5"),
        Rc::from("Zlib"),
    )))
}
