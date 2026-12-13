use crate::jayess_window::{NativeView, WindowHandle, WindowState};
use crate::jayess_window_event::named;
use crate::jayess_window_frame::Presenter;
use crate::jayess_window_render_queue;
use std::{
    cell::RefCell,
    rc::{Rc, Weak},
    time::{Duration, Instant},
};
use winit::{
    application::ApplicationHandler,
    dpi::LogicalSize,
    event::WindowEvent,
    event_loop::{ActiveEventLoop, EventLoop},
    platform::pump_events::EventLoopExtPumpEvents,
    window::{Window, WindowId},
};

thread_local! {
    static DRIVER: RefCell<Option<Driver>> = const { RefCell::new(None) };
}

struct Driver {
    event_loop: EventLoop<()>,
    app: App,
}

#[derive(Default)]
struct App {
    windows: Vec<Weak<RefCell<WindowState>>>,
}

pub(crate) fn attach(window: &WindowHandle) {
    DRIVER.with(|slot| {
        let mut driver = slot.borrow_mut();
        let driver = driver.get_or_insert_with(|| Driver {
            event_loop: EventLoop::new()
                .unwrap_or_else(|error| panic!("Jayess window event loop unavailable: {error}")),
            app: App::default(),
        });
        driver.app.windows.push(Rc::downgrade(window));
    });
}

pub(crate) fn pump(handle: &WindowHandle, timeout: Duration) {
    let windows = DRIVER.with(|slot| {
        let mut driver = slot.borrow_mut();
        let Some(driver) = driver.as_mut() else {
            return Vec::new();
        };
        let windows: Vec<_> = driver
            .app
            .windows
            .iter()
            .filter_map(Weak::upgrade)
            .collect();
        let now = Instant::now();
        let timeout = windows
            .iter()
            .filter_map(jayess_window_render_queue::deadline)
            .fold(timeout, |remaining, deadline| {
                remaining.min(deadline.saturating_duration_since(now))
            });
        let timeout = windows.iter().fold(timeout, |wait, handle| handle.borrow().children.wait(wait));
        driver
            .event_loop
            .pump_app_events(Some(timeout), &mut driver.app);
        windows
    });
    if let Some(error) = &handle.borrow().error {
        panic!("Jayess window: {error}");
    }
    let now = Instant::now();
    for window in windows {
        jayess_window_render_queue::tick(&window, now);
        crate::jayess_window_children::place(&window);
    }
}

impl App {
    fn open_pending(&mut self, event_loop: &ActiveEventLoop) {
        self.windows.retain(|window| window.strong_count() > 0);
        for window in self.windows.iter().filter_map(Weak::upgrade) {
            let mut state = window.borrow_mut();
            if state.closing || state.view.is_some() || state.error.is_some() {
                continue;
            }
            let settings = &state.settings;
            let attrs = Window::default_attributes()
                .with_title(settings.0.as_ref())
                .with_inner_size(LogicalSize::new(settings.1, settings.2))
                .with_decorations(settings.3)
                .with_visible(state.visible);
            let view = event_loop
                .create_window(attrs)
                .map_err(|error| error.to_string())
                .and_then(|window| {
                    window.set_ime_allowed(true);
                    let window = Rc::new(window);
                    Presenter::new(window.clone())
                        .map(|presenter| NativeView { window, presenter })
                        .map_err(|error| error.to_string())
                });
            match view {
                Ok(view) => {
                    if state.visible {
                        view.window.request_redraw();
                    }
                    state.view = Some(view);
                }
                Err(error) => state.error = Some(error),
            }
        }
    }
}

impl ApplicationHandler for App {
    fn resumed(&mut self, event_loop: &ActiveEventLoop) {
        self.open_pending(event_loop);
    }

    fn about_to_wait(&mut self, event_loop: &ActiveEventLoop) {
        self.open_pending(event_loop);
    }

    fn window_event(&mut self, _: &ActiveEventLoop, id: WindowId, event: WindowEvent) {
        let Some(handle) = self
            .windows
            .iter()
            .filter_map(Weak::upgrade)
            .find(|handle| {
                handle
                    .borrow()
                    .view
                    .as_ref()
                    .is_some_and(|view| view.window.id() == id)
            })
        else {
            return;
        };
        let mut state = handle.borrow_mut();
        if matches!(event, WindowEvent::CloseRequested | WindowEvent::Destroyed) {
            state.request_close();
            return;
        }
        state.queue_input(&event);
        if matches!(
            event,
            WindowEvent::Resized(_) | WindowEvent::ScaleFactorChanged { .. }
        ) {
            if let Some(view) = &state.view {
                view.window.request_redraw();
            }
        }
        if matches!(event, WindowEvent::RedrawRequested) && state.visible && !state.closing {
            let frame = state.render_queue.frame().cloned();
            let view = state.view.as_mut().expect("Redraw requires a native view");
            match view.presenter.render(&view.window, frame.as_ref()) {
                Ok(true) => {
                    state.render_queue.presented();
                    state.frame_clock.presented(Instant::now());
                    state.events.push_back(named("presented"));
                }
                Ok(false) => {}
                Err(error) => state.error = Some(error.to_string()),
            }
        }
    }
}
