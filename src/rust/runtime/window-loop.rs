use crate::jayess_window::{NativeView, WindowHandle, WindowState};
use crate::jayess_window_event::named;
use crate::jayess_window_frame::Presenter;
use std::{
    cell::RefCell,
    rc::{Rc, Weak},
    sync::Arc,
    time::Duration,
};
use winit::{
    application::ApplicationHandler,
    event::WindowEvent,
    event_loop::{ActiveEventLoop, EventLoop},
    platform::pump_events::EventLoopExtPumpEvents,
    window::WindowId,
};

thread_local! {
    static DRIVER: RefCell<Option<Driver>> = const { RefCell::new(None) };
    #[cfg(target_os = "linux")]
    static USE_X11: std::cell::Cell<bool> = const { std::cell::Cell::new(false) };
}

#[cfg(target_os = "linux")]
pub(crate) fn use_x11() { USE_X11.with(|value| value.set(true)); }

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
        let driver = driver.get_or_insert_with(|| {
            let mut builder = EventLoop::builder();
            #[cfg(target_os = "linux")]
            if USE_X11.with(std::cell::Cell::get) {
                use winit::platform::x11::EventLoopBuilderExtX11;
                builder.with_x11();
            }
            Driver {
                event_loop: builder.build()
                    .unwrap_or_else(|error| panic!("Jayess window event loop unavailable: {error}")),
                app: App::default(),
            }
        });
        driver.app.windows.push(Rc::downgrade(window));
    });
}

pub(crate) fn pump(handle: &WindowHandle, timeout: Duration) {
    let windows = pump_driver(timeout);
    if let Some(error) = &handle.borrow().error {
        panic!("Jayess window: {error}");
    }
    for window in windows {
        crate::jayess_window_children::place(&window);
    }
}

pub(crate) fn pump_pending() {
    pump_driver(Duration::ZERO);
}

fn pump_driver(timeout: Duration) -> Vec<WindowHandle> {
    DRIVER.with(|slot| {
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
        let timeout = windows.iter().fold(timeout, |wait, handle| handle.borrow().children.wait(wait));
        driver
            .event_loop
            .pump_app_events(Some(timeout), &mut driver.app);
        windows
    })
}

impl App {
    fn open_pending(&mut self, event_loop: &ActiveEventLoop) {
        self.windows.retain(|window| window.strong_count() > 0);
        for window in self.windows.iter().filter_map(Weak::upgrade) {
            let mut state = window.borrow_mut();
            if state.closing || state.view.is_some() || state.error.is_some() {
                continue;
            }
            let attrs = state.attributes.clone().with_visible(state.visible);
            let view = event_loop
                .create_window(attrs)
                .map_err(|error| error.to_string())
                .map(|window| {
                    window.set_ime_allowed(true);
                    NativeView { window: Arc::new(window), presenter: None }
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
        if matches!(event, WindowEvent::RedrawRequested) && state.visible && !state.closing && state.renderer.is_none() {
            let frame = match state.render_queue.frame() {
                Ok(frame) => frame,
                Err(error) => { state.error = Some(error.to_string()); return; }
            };
            let view = state.view.as_mut().expect("Redraw requires a native view");
            if view.presenter.is_none() {
                match Presenter::new(view.window.clone()) {
                    Ok(presenter) => view.presenter = Some(presenter),
                    Err(error) => { state.error = Some(error.to_string()); return; }
                }
            }
            match view.presenter.as_mut().unwrap().render(&view.window, frame.as_ref()) {
                Ok(true) => {
                    state.render_queue.presented();
                    state.frame_clock.presented(std::time::Instant::now());
                    state.events.push_back(named("presented"));
                }
                Ok(false) => {}
                Err(error) => state.error = Some(error.to_string()),
            }
        }
    }
}
