use crate::jayess_window_callbacks::{dispatch_pending, Callbacks};
use crate::jayess_window_children::Children;
use crate::jayess_window_event::{named, Event};
use crate::jayess_window_frame::Presenter;
use crate::jayess_window_frame_schedule::Frames;
use crate::jayess_window_input::Input;
use crate::jayess_window_loop::{attach, pump};
use crate::jayess_window_pacing::FrameClock;
use crate::jayess_window_pixels::{Bytes, Pixels};
use crate::jayess_window_render_queue::RenderQueue;
use crate::jayess_window_renderer::{self as renderer, Renderer};
use std::{
    cell::RefCell,
    collections::VecDeque,
    rc::Rc,
    sync::Arc,
    time::{Duration, Instant},
};
use winit::{
    dpi::LogicalSize,
    window::{Fullscreen, Window, WindowAttributes},
};

type Settings = (Rc<str>, f64, f64, bool);
pub(crate) type WindowHandle = Rc<RefCell<WindowState>>;

pub(crate) struct NativeView {
    pub(crate) window: Arc<Window>,
    pub(crate) presenter: Option<Presenter>,
}

pub(crate) struct WindowState {
    pub(crate) children: Children,
    pub(crate) attributes: WindowAttributes,
    pub(crate) visible: bool,
    pub(crate) closing: bool,
    pub(crate) view: Option<NativeView>,
    pub(crate) render_queue: RenderQueue,
    pub(crate) error: Option<String>,
    pub(crate) events: VecDeque<Event>,
    pub(crate) input: Input,
    pub(crate) callbacks: Callbacks,
    pub(crate) frames: Frames,
    pub(crate) frame_clock: FrameClock,
    pub(crate) renderer: Option<Renderer>,
    pub(crate) rendering: bool,
}

impl WindowState {
    pub(crate) fn queue_input(&mut self, event: &winit::event::WindowEvent) {
        self.input.queue(event, &mut self.events);
    }

    pub(crate) fn request_close(&mut self) {
        if !self.closing {
            self.closing = true;
            self.events.push_back(named("close"));
        }
    }
}

pub(crate) fn create(settings: Settings) -> WindowHandle {
    create_configured(attributes(settings))
}

pub(crate) fn attributes((title, width, height, frame): Settings) -> WindowAttributes {
    for dimension in [width, height] {
        assert!(
            dimension >= 1.0 && dimension <= f64::from(i32::MAX) && dimension.fract() == 0.0,
            "Jayess window dimensions must be positive integers"
        );
    }
    Window::default_attributes()
        .with_title(title.as_ref())
        .with_inner_size(LogicalSize::new(width, height))
        .with_decorations(frame)
}

pub(crate) fn create_configured(attributes: WindowAttributes) -> WindowHandle {
    let state = Rc::new(RefCell::new(WindowState {
        children: Children::default(),
        attributes,
        visible: false,
        closing: false,
        view: None,
        render_queue: RenderQueue::default(),
        error: None,
        events: VecDeque::new(),
        input: Input::default(),
        callbacks: Callbacks::default(),
        frames: Frames::default(),
        frame_clock: FrameClock::default(),
        renderer: None,
        rendering: false,
    }));
    attach(&state);
    pump(&state, Duration::ZERO);
    state
}

fn visibility(handle: WindowHandle, visible: bool) {
    let mut state = handle.borrow_mut();
    if state.closing || state.visible == visible {
        return;
    }
    state.visible = visible;
    if let Some(view) = &state.view {
        view.window.set_visible(visible);
        if visible {
            view.window.request_redraw();
        }
    }
}

pub(crate) fn show(handle: WindowHandle) {
    visibility(handle, true);
}
pub(crate) fn hide(handle: WindowHandle) {
    visibility(handle, false);
}

pub(crate) fn frame(handle: WindowHandle, enabled: bool) {
    let mut state = handle.borrow_mut();
    state.attributes.decorations = enabled;
    if let Some(view) = &state.view {
        view.window.set_decorations(enabled);
    }
}

pub(crate) fn set_fullscreen(handle: WindowHandle, enabled: bool) -> bool {
    let state = handle.borrow();
    let Some(view) = state.view.as_ref().filter(|_| !state.closing) else {
        return false;
    };
    view.window.set_fullscreen(enabled.then_some(Fullscreen::Borderless(None)));
    true
}

pub(crate) fn is_fullscreen(handle: WindowHandle) -> bool {
    let state = handle.borrow();
    !state.closing && state.view.as_ref().is_some_and(|view| view.window.fullscreen().is_some())
}

pub(crate) fn set_title(handle: WindowHandle, title: Rc<str>) {
    let mut state = handle.borrow_mut();
    if let Some(view) = &state.view {
        view.window.set_title(&title);
    }
    state.attributes.title = title.to_string();
}

pub(crate) fn request_close(handle: WindowHandle) {
    handle.borrow_mut().request_close();
}
pub(crate) fn should_close(handle: WindowHandle) -> bool {
    handle.borrow().closing
}

pub(crate) fn close(handle: WindowHandle) {
    request_close(handle.clone());
    if handle.borrow().rendering { return; }
    renderer::detach(&handle);
    let (children, view) = {
        let mut state = handle.borrow_mut();
        state.visible = false;
        state.render_queue.release();
        state.frames = Frames::default();
        if let Some(view) = &state.view { view.window.set_visible(false); }
        (std::mem::take(&mut state.children), state.view.take())
    };
    drop(children);
    drop(view);
}

pub(crate) fn native_window(handle: &WindowHandle) -> Arc<Window> {
    handle.borrow().view.as_ref().map(|view| view.window.clone()).unwrap_or_else(|| {
        std::panic::resume_unwind(Box::new(("jayess:throw", "Native window is closed".to_owned())))
    })
}

fn frame_source(bytes: Bytes, width: f64, height: f64) -> Pixels {
    Pixels::new(bytes, width, height).unwrap_or_else(frame_error)
}

fn frame_error<T>(error: std::io::Error) -> T {
    std::panic::resume_unwind(Box::new(("jayess:throw", format!("window: {error}"))))
}

pub(crate) fn present(handle: WindowHandle, bytes: Bytes, width: f64, height: f64) {
    let mut state = handle.borrow_mut();
    if state.closing || state.renderer.is_some() {
        return;
    }
    state.render_queue.present(frame_source(bytes, width, height)).unwrap_or_else(frame_error);
    if let Some(view) = &state.view {
        view.window.request_redraw();
    }
}

pub(crate) fn request_render(handle: WindowHandle, bytes: Bytes, width: f64, height: f64) {
    let mut state = handle.borrow_mut();
    if state.closing || state.renderer.is_some() {
        return;
    }
    state.render_queue.schedule(frame_source(bytes, width, height));
    if let Some(view) = &state.view {
        view.window.request_redraw();
    }
}

pub(crate) fn width(handle: WindowHandle) -> f64 {
    let state = handle.borrow();
    state.view.as_ref().map_or_else(
        || state.attributes.inner_size.map_or(0.0, |size| size.to_logical::<f64>(1.0).width),
        |view| f64::from(view.window.inner_size().width),
    )
}

pub(crate) fn height(handle: WindowHandle) -> f64 {
    let state = handle.borrow();
    state.view.as_ref().map_or_else(
        || state.attributes.inner_size.map_or(0.0, |size| size.to_logical::<f64>(1.0).height),
        |view| f64::from(view.window.inner_size().height),
    )
}

pub(crate) fn scale_factor(handle: WindowHandle) -> f64 {
    handle
        .borrow()
        .view
        .as_ref()
        .map_or(1.0, |view| view.window.scale_factor())
}

pub(crate) fn poll_event(handle: WindowHandle) -> Option<Event> {
    pump(&handle, Duration::ZERO);
    handle.borrow_mut().events.pop_front()
}

pub(crate) fn poll_events(handle: WindowHandle) -> Rc<Vec<Event>> {
    pump(&handle, Duration::ZERO);
    let batch = handle.borrow_mut().events.drain(..).collect();
    Rc::new(batch)
}

pub(crate) fn wait_event(handle: WindowHandle, millis: f64) -> Option<Event> {
    let timeout = Duration::try_from_secs_f64(millis / 1000.0)
        .expect("Jayess window timeout must be nonnegative and finite");
    let queued = handle.borrow_mut().events.pop_front();
    if queued.is_some() || handle.borrow().closing {
        return queued;
    }
    pump(&handle, timeout);
    handle.borrow_mut().events.pop_front()
}

pub(crate) fn run(handle: WindowHandle) {
    show(handle.clone());
    while !handle.borrow().closing {
        step(&handle);
    }
    if has_work(&handle) {
        dispatch_pending(&handle, false);
    }
    close(handle);
}

pub(crate) fn step(handle: &WindowHandle) {
    step_all(std::slice::from_ref(handle));
}

pub(crate) fn step_all(handles: &[WindowHandle]) {
    let Some(first) = handles.first() else { return };
    let now = Instant::now();
    let timeout = handles.iter().fold(Duration::from_millis(250), |wait, handle| {
        let state = handle.borrow();
        if state.frames.pending() || renderer::active(&state) { wait.min(state.frame_clock.wait(now)) }
        else { wait }
    });
    pump(first, crate::jayess_window_timer_timeout(timeout));
    for handle in handles {
        if has_work(handle) { dispatch_pending(handle, false); }
    }
    if handles.iter().any(|handle| !handle.borrow().closing) {
        crate::jayess_window_dispatch_timers();
    }
}

fn has_work(handle: &WindowHandle) -> bool {
    let state = handle.borrow();
    state.callbacks.has_listeners() || state.frames.pending() || renderer::active(&state)
}
