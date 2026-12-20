use crate::jayess_cef_client::Events;
#[cfg(target_os = "macos")]
use crate::jayess_cef_macos_view::resize;
use crate::jayess_webview_ipc::Bridge;
use crate::jayess_webview_scripts::ScriptQueue;
use crate::jayess_window_children::ChildView;
#[cfg(windows)]
use jayess_cef_native as cef;
use jayess_cef_native::*;
use std::{
    cell::Cell,
    rc::Rc,
    sync::{atomic::Ordering, Arc},
};
use winit::{
    raw_window_handle::{HasWindowHandle, RawWindowHandle},
    window::Window,
};

pub(crate) struct Mounted {
    pub(crate) browser: Browser,
    pub(crate) events: Arc<Events>,
    pub(crate) bridge: Option<Rc<Bridge>>,
    pub(crate) scripts: ScriptQueue,
    pub(crate) bounds: Cell<[u32; 4]>,
    pub(crate) closing: Cell<bool>,
}

impl Mounted {
    pub(crate) fn eval(&self, script: &str) {
        if let Some(frame) = self.browser.main_frame() {
            let url = CefString::from(&frame.url());
            frame.execute_java_script(Some(&CefString::from(script)), Some(&url), 0);
        }
    }
    pub(crate) fn alive(&self) -> bool {
        !self.closing.get() && !self.events.closed.load(Ordering::Acquire)
    }
}

impl ChildView for Mounted {
    fn place(&self, bounds: [u32; 4], visible: bool) {
        if !visible || !self.alive() {
            return;
        }
        if self.bounds.replace(bounds) != bounds {
            resize(&self.browser, bounds);
        }
        if self.events.loaded.load(Ordering::Acquire) {
            let scripts = {
                let mut queue = self.scripts.borrow_mut();
                queue.page_loaded(true);
                queue.take_ready()
            };
            for script in scripts {
                self.eval(&script);
            }
        }
        if let (Some(bridge), Some(frame)) = (&self.bridge, self.browser.main_frame()) {
            let messages = std::mem::take(&mut *self.events.messages.lock().unwrap());
            for message in messages {
                bridge.receive(message);
            }
            if bridge.has_pending() {
                bridge.dispatch(&CefString::from(&frame.url()).to_string(), |script| {
                    self.eval(script)
                });
            }
        }
    }
    fn ready_to_close(&self) -> bool {
        if self.alive() {
            self.closing.set(true);
            if let Some(host) = self.browser.host() {
                host.close_browser(1);
            }
        }
        // CEF closes its own X11 child window before the parent can be destroyed.
        self.events.closed.load(Ordering::Acquire)
            || (cfg!(any(windows, target_os = "macos")) && self.events.may_destroy.load(Ordering::Acquire))
    }
    fn detach(&self) {
        self.ready_to_close();
        if let Some(bridge) = &self.bridge {
            bridge.clear();
        }
    }
    fn needs_idle_ticks(&self) -> bool {
        true
    }
}

pub(crate) fn info(window: &Window) -> Result<WindowInfo, String> {
    let handle = window
        .window_handle()
        .map_err(|error| error.to_string())?
        .as_raw();
    #[cfg(not(target_os = "macos"))]
    let size = window.inner_size();
    #[cfg(not(target_os = "macos"))]
    let rect = Rect {
        x: 0,
        y: 0,
        width: size.width as i32,
        height: size.height as i32,
    };
    let info = WindowInfo {
        runtime_style: RuntimeStyle::ALLOY,
        ..Default::default()
    };
    #[cfg(windows)]
    if let RawWindowHandle::Win32(value) = handle {
        return Ok(info.set_as_child(cef::sys::HWND(value.hwnd.get() as _), &rect));
    }
    #[cfg(target_os = "linux")]
    if let RawWindowHandle::Xlib(value) = handle {
        return Ok(info.set_as_child(value.window as _, &rect));
    }
    #[cfg(target_os = "macos")]
    if let RawWindowHandle::AppKit(value) = handle {
        return Ok(crate::jayess_cef_macos_view::attach(info, window, value));
    }
    Err("CEF needs a Win32, X11 or AppKit host window".into())
}

#[cfg(windows)]
fn resize(browser: &Browser, [x, y, width, height]: [u32; 4]) {
    use jayess_webgui_win32::Win32::UI::WindowsAndMessaging::MoveWindow;
    if let Some(host) = browser.host() {
        let handle = host.window_handle().0;
        if !handle.is_null() {
            // The CEF browser keeps ownership of its native child window.
            unsafe {
                MoveWindow(handle.cast(), x as i32, y as i32, width as i32, height as i32, 1);
            }
        }
    }
}

#[cfg(target_os = "linux")]
fn resize(browser: &Browser, [x, y, width, height]: [u32; 4]) {
    use jayess_webgui_x11::{
        connection::Connection,
        protocol::xproto::{ConfigureWindowAux, ConnectionExt},
    };
    let Some(host) = browser.host() else {
        return;
    };
    let Ok((connection, _)) = jayess_webgui_x11::connect(None) else {
        return;
    };
    let bounds = ConfigureWindowAux::new()
        .x(x as i32)
        .y(y as i32)
        .width(width.max(1))
        .height(height.max(1));
    let _ = connection.configure_window(host.window_handle() as u32, &bounds);
    let _ = connection.flush();
}
