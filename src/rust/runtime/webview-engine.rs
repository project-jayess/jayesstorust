use crate::jayess_webview_assets::Assets;
use crate::jayess_webview_ipc::Bridge;
use crate::jayess_webview_scripts::ScriptQueue;
use crate::jayess_window_link::is_http;
use jayess_wry::{NewWindowResponse, PageLoadEvent, WebView, WebViewBuilder};
use std::{cell::RefCell, collections::VecDeque, rc::Rc, sync::Arc};
use winit::window::Window;

pub(crate) type Event = Rc<RefCell<(Rc<str>, Rc<str>, Rc<str>)>>;
pub(crate) type Queue = Rc<RefCell<VecDeque<Event>>>;

pub(crate) fn push(queue: &Queue, kind: &str, url: &str, detail: &str) {
    const LIMIT: usize = 256;
    let mut pending = queue.borrow_mut();
    if pending.len() == LIMIT {
        pending.pop_front();
    }
    pending.push_back(Rc::new(RefCell::new((
        Rc::from(kind),
        Rc::from(url),
        Rc::from(detail),
    ))));
}

pub(crate) fn drain(queue: &Queue) -> Rc<Vec<Event>> {
    Rc::new(queue.borrow_mut().drain(..).collect())
}

pub(crate) fn build(
    window: &Window,
    scheme: String,
    assets: Arc<Assets>,
    queue: Queue,
    scripts: ScriptQueue,
    bridge: Option<Rc<Bridge>>,
) -> Result<WebView, String> {
    initialize(window)?;
    let navigation = queue.clone();
    let builder = WebViewBuilder::new();
    #[cfg(windows)]
    let builder = {
        use jayess_wry::WebViewBuilderExtWindows;
        builder.with_https_scheme(true)
    };
    let builder = match bridge {
        Some(bridge) => builder
            .with_initialization_script(bridge.initialization())
            .with_ipc_handler(move |request| bridge.receive(request)),
        None => builder,
    };
    builder
        .with_visible(false)
        .with_focused(false)
        .with_incognito(true)
        .with_custom_protocol(scheme.clone(), move |_, request| assets.respond(request))
        .with_new_window_req_handler(|_, _| NewWindowResponse::Deny)
        .with_navigation_handler(move |url| {
            if url == "about:blank" {
                return true;
            }
            let allowed = is_http(&url) || url.starts_with(&format!("{scheme}://app/"));
            push(
                &navigation,
                if allowed { "navigation" } else { "blocked" },
                &url,
                "",
            );
            allowed
        })
        .with_on_page_load_handler(move |event, url| {
            if url != "about:blank" {
                let kind = match event {
                    PageLoadEvent::Started => "loadStart",
                    PageLoadEvent::Finished => "load",
                };
                scripts.borrow_mut().page_loaded(kind == "load");
                push(&queue, kind, &url, "");
            }
        })
        .build_as_child(window)
        .map_err(|error| error.to_string())
}

#[cfg(target_os = "linux")]
fn initialize(window: &Window) -> Result<(), String> {
    use jayess_wry::raw_window_handle::{HasWindowHandle, RawWindowHandle};
    let raw = window
        .window_handle()
        .map_err(|error| error.to_string())?
        .as_raw();
    if !matches!(raw, RawWindowHandle::Xlib(_)) {
        return Err("WebView needs an X11 window on Linux".into());
    }
    if !jayess_webview_gtk::is_initialized() {
        jayess_webview_gtk::gdk::set_allowed_backends("x11");
        jayess_webview_gtk::init().map_err(|error| error.to_string())?;
    }
    Ok(())
}

#[cfg(not(target_os = "linux"))]
fn initialize(_: &Window) -> Result<(), String> {
    Ok(())
}

pub(crate) fn pump() {
    #[cfg(target_os = "linux")]
    for _ in 0..32 {
        if !jayess_webview_gtk::events_pending() {
            break;
        }
        jayess_webview_gtk::main_iteration_do(false);
    }
}
