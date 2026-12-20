use crate::jayess_webgui_opacity;
use crate::jayess_webgui_options::{self, Options};
use crate::jayess_webview_ipc::Handler;
use crate::jayess_window::{self as window, WindowHandle};
use crate::jayess_window_children;
use crate::jayess_window_renderer::{self as renderer, Draw};
use std::{cell::RefCell, rc::Rc};

pub(crate) type RunScript = Rc<dyn Fn(Rc<str>) -> bool>;
pub(crate) type OnRequest = Rc<dyn Fn(Handler) -> bool>;
pub(crate) type AttachRenderer = Rc<dyn Fn(f64, Draw) -> bool>;
type DetachRenderer = Rc<dyn Fn() -> bool>;
pub(crate) type WebWindow = Rc<RefCell<(RunScript, OnRequest, AttachRenderer, DetachRenderer)>>;
pub(crate) type PackedFile = (&'static str, (&'static str, &'static [u8]));
pub(crate) type Bundle = (Option<&'static str>, Vec<PackedFile>);
pub(crate) const MISSING_INDEX: &str =
    "<!doctype html><meta charset=utf-8><title>Missing index.html</title><h1>index.html is missing</h1>";

thread_local! {
    static OPEN_WINDOWS: RefCell<Vec<WindowHandle>> = const { RefCell::new(Vec::new()) };
}

pub(crate) fn create(options: Options) -> Result<WindowHandle, String> {
    let (attributes, opacity) = jayess_webgui_options::resolve(options)?;
    let host = window::create_configured(attributes);
    if let Err(detail) = jayess_webgui_opacity::apply(&host, opacity) {
        window::close(host);
        return Err(detail);
    }
    Ok(host)
}

pub(crate) fn show(host: WindowHandle) {
    window::show(host.clone());
    let placement = {
        let state = host.borrow();
        state
            .attributes
            .position
            .zip(state.view.as_ref().map(|view| view.window.clone()))
    };
    if let Some((position, native)) = placement {
        native.set_outer_position(position);
    }
    OPEN_WINDOWS.with(|windows| windows.borrow_mut().push(host));
}

#[cfg(target_os = "macos")]
pub(crate) fn request_close_all() {
    OPEN_WINDOWS.with(|windows| {
        for host in windows.borrow().iter() {
            host.borrow_mut().request_close();
        }
    });
}

pub(crate) fn handle(host: WindowHandle, run: RunScript, on_request: OnRequest) -> WebWindow {
    let weak = Rc::downgrade(&host);
    let target = weak.clone();
    let attach: AttachRenderer = Rc::new(move |panel, callback| {
        target.upgrade().is_some_and(|host| renderer::attach(&host, panel, callback))
    });
    let detach: DetachRenderer = Rc::new(move || {
        weak.upgrade().is_some_and(|host| renderer::detach(&host))
    });
    Rc::new(RefCell::new((run, on_request, attach, detach)))
}

pub(crate) fn run_pending(pump: impl Fn()) {
    loop {
        pump();
        let active = OPEN_WINDOWS.with(|windows| windows.borrow().clone());
        for host in active {
            if window::should_close(host.clone()) && jayess_window_children::ready_to_close(&host) {
                window::close(host.clone());
                OPEN_WINDOWS.with(|windows| windows.borrow_mut().retain(|entry| !Rc::ptr_eq(entry, &host)));
            }
        }
        let active = OPEN_WINDOWS.with(|windows| windows.borrow().clone());
        if active.is_empty() { break; }
        window::step_all(&active);
    }
}

pub(crate) fn fail(api: &str, operation: &str, detail: &str) -> ! {
    std::panic::resume_unwind(Box::new((
        "jayess:throw",
        format!("{api}.{operation}: {detail}"),
    )))
}
