use crate::jayess_skia_raster::RasterSurface;
use crate::jayess_window_callbacks::{dispatch_pending, Callbacks};
use crate::jayess_window_children::Children;
use crate::jayess_window_event::{named, Event};
use crate::jayess_window_frame::Presenter;
use crate::jayess_window_frame_schedule::Frames;
use crate::jayess_window_input::Input;
use crate::jayess_window_loop::{attach, pump};
use crate::jayess_window_pacing::FrameClock;
use crate::jayess_window_render_queue::RenderQueue;
use std::{
    cell::RefCell,
    collections::VecDeque,
    rc::Rc,
    time::{Duration, Instant},
};
use winit::window::Window;

type Settings = (Rc<str>, f64, f64, bool);
pub(crate) type WindowHandle = Rc<RefCell<WindowState>>;

pub(crate) struct NativeView {
    pub(crate) window: Rc<Window>,
    pub(crate) presenter: Presenter,
}

pub(crate) struct WindowState {
    pub(crate) children: Children,
    pub(crate) settings: Settings,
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
    for dimension in [settings.1, settings.2] {
        assert!(
            dimension >= 1.0 && dimension <= f64::from(i32::MAX) && dimension.fract() == 0.0,
            "Jayess window dimensions must be positive integers"
        );
    }
    let state = Rc::new(RefCell::new(WindowState {
        children: Children::default(),
        settings,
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
    state.settings.3 = enabled;
    if let Some(view) = &state.view {
        view.window.set_decorations(enabled);
    }
}

pub(crate) fn set_title(handle: WindowHandle, title: Rc<str>) {
    let mut state = handle.borrow_mut();
    if let Some(view) = &state.view {
        view.window.set_title(&title);
    }
    state.settings.0 = title;
}

pub(crate) fn request_close(handle: WindowHandle) {
    handle.borrow_mut().request_close();
}
pub(crate) fn should_close(handle: WindowHandle) -> bool {
    handle.borrow().closing
}

pub(crate) fn close(handle: WindowHandle) {
    let (children, view) = {
        let mut state = handle.borrow_mut();
        state.request_close();
        state.visible = false;
        state.render_queue.release();
        state.frames = Frames::default();
        (std::mem::take(&mut state.children), state.view.take())
    };
    drop(children);
    drop(view);
}

pub(crate) fn present(handle: WindowHandle, surface: RasterSurface) {
    let mut state = handle.borrow_mut();
    if state.closing {
        return;
    }
    state.children.present(&surface);
    state.render_queue.present(surface);
    if let Some(view) = &state.view {
        view.window.request_redraw();
    }
}

pub(crate) fn request_render(handle: WindowHandle, surface: RasterSurface) {
    let mut state = handle.borrow_mut();
    if state.closing {
        return;
    }
    state.children.present(&surface);
    state.render_queue.schedule(surface);
    if let Some(view) = &state.view {
        view.window.request_redraw();
    }
}

pub(crate) fn width(handle: WindowHandle) -> f64 {
    let state = handle.borrow();
    state.view.as_ref().map_or(state.settings.1, |view| {
        f64::from(view.window.inner_size().width)
    })
}

pub(crate) fn height(handle: WindowHandle) -> f64 {
    let state = handle.borrow();
    state.view.as_ref().map_or(state.settings.2, |view| {
        f64::from(view.window.inner_size().height)
    })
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
    loop {
        let timeout = {
            let state = handle.borrow();
            if state.closing {
                break;
            }
            let idle = Duration::from_millis(250);
            if state.frames.pending() {
                idle.min(state.frame_clock.wait(Instant::now()))
            } else {
                idle
            }
        };
        pump(&handle, crate::jayess_window_timer_timeout(timeout));
        if has_work(&handle) {
            dispatch_pending(&handle, false);
        }
        if !handle.borrow().closing {
            crate::jayess_window_dispatch_timers();
        }
    }
    if has_work(&handle) {
        dispatch_pending(&handle, false);
    }
    close(handle);
}

fn has_work(handle: &WindowHandle) -> bool {
    let state = handle.borrow();
    state.callbacks.has_listeners() || state.frames.pending()
}
