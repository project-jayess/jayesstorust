use crate::jayess_webview_assets::{Asset, Assets};
use crate::jayess_webview_engine::{self as engine, Queue};
use crate::jayess_webview_ipc::{Bridge, Handler, Source};
use crate::jayess_webview_ipc_origin::packaged_origin;
use crate::jayess_webview_layout::{Mounted, Pixels};
use crate::jayess_webview_scripts::ScriptQueue;
use crate::jayess_window::{WindowHandle, WindowState};
use crate::jayess_window_children::ChildView;
use crate::jayess_window_link::is_http;
use jayess_wry::WebView;
use std::{
    any::Any,
    cell::RefCell,
    rc::{Rc, Weak},
    sync::{
        atomic::{AtomicU64, Ordering},
        Arc,
    },
};

pub(crate) type WebViewHandle = Rc<Browser>;
type Bounds = Rc<RefCell<(f64, f64, f64, f64)>>;

pub(crate) struct Browser {
    id: Rc<str>,
    window: Weak<RefCell<WindowState>>,
    scheme: String,
    assets: Arc<Assets>,
    events: Queue,
    scripts: ScriptQueue,
    bridge: Option<Rc<Bridge>>,
    inner: RefCell<Option<Mounted>>,
}

pub(crate) fn create(window: WindowHandle, id: Rc<str>) -> WebViewHandle {
    create_with_assets(window, id, Vec::new())
}

pub(crate) fn create_with_assets(
    window: WindowHandle,
    id: Rc<str>,
    files: Vec<(&str, Rc<Asset>)>,
) -> WebViewHandle {
    create_browser(window, id, files, None)
}

pub(crate) fn create_browser(
    window: WindowHandle,
    id: Rc<str>,
    files: Vec<(&str, Rc<Asset>)>,
    source: Option<Source<'_>>,
) -> WebViewHandle {
    static NEXT: AtomicU64 = AtomicU64::new(1);
    let native = {
        let state = window.borrow();
        assert!(!state.closing, "Cannot add a WebView to a closing window");
        assert!(
            !id.is_empty() && !state.children.contains(&id),
            "WebView requires a unique nonempty id"
        );
        state
            .view
            .as_ref()
            .expect("WebView requires an open native window")
            .window
            .clone()
    };
    let scheme = format!("jayess-view-{}", NEXT.fetch_add(1, Ordering::Relaxed));
    let assets = Arc::new(Assets::new(files));
    let events = Queue::default();
    let scripts = ScriptQueue::default();
    let bridge = source.and_then(|source| Bridge::new(source, packaged_origin(&scheme), &window));
    let webview = engine::build(
        &native,
        scheme.clone(),
        assets.clone(),
        events.clone(),
        scripts.clone(),
        bridge.clone(),
    )
    .unwrap_or_else(|error| panic!("Jayess WebView: {error}"));
    let browser = Rc::new(Browser {
        id: id.clone(),
        window: Rc::downgrade(&window),
        scheme,
        assets,
        events,
        scripts,
        bridge,
        inner: RefCell::new(Some(Mounted {
            webview,
            pixels: None,
            requested: None,
        })),
    });
    window.borrow_mut().children.insert(id, browser.clone());
    browser
}

pub(crate) fn id(browser: Option<WebViewHandle>) -> Rc<str> {
    browser.map_or_else(|| "".into(), |view| view.id.clone())
}

pub(crate) fn find(window: WindowHandle, id: Rc<str>) -> Option<WebViewHandle> {
    let child: Rc<dyn Any> = window.borrow().children.get(&id)?;
    child.downcast().ok()
}

pub(crate) fn bounds(browser: WebViewHandle) -> Bounds {
    let (x, y, width, height) = browser
        .inner
        .borrow()
        .as_ref()
        .and_then(|mounted| mounted.pixels)
        .unwrap_or_default();
    Rc::new(RefCell::new((
        x.into(),
        y.into(),
        width.into(),
        height.into(),
    )))
}

pub(crate) fn set_bounds(browser: WebViewHandle, x: f64, y: f64, width: f64, height: f64) -> bool {
    let coordinate = |value: f64| {
        value.fract() == 0.0 && (f64::from(i32::MIN)..=f64::from(i32::MAX)).contains(&value)
    };
    let dimension =
        |value: f64| value.fract() == 0.0 && (1.0..=f64::from(u32::MAX)).contains(&value);
    if !coordinate(x) || !coordinate(y) || !dimension(width) || !dimension(height) {
        return browser.error("WebView bounds require integer coordinates and positive dimensions");
    }
    let bounds: Pixels = (x as i32, y as i32, width as u32, height as u32);
    let mut inner = browser.inner.borrow_mut();
    let Some(mounted) = inner.as_mut() else {
        return false;
    };
    mounted.requested = Some(bounds);
    true
}

impl Browser {
    fn perform(&self, operation: impl FnOnce(&WebView) -> jayess_wry::Result<()>) -> bool {
        let inner = self.inner.borrow();
        let Some(mounted) = inner.as_ref() else {
            return false;
        };
        match operation(&mounted.webview) {
            Ok(()) => true,
            Err(error) => self.error(&error.to_string()),
        }
    }

    fn load(&self, path: &str) -> bool {
        let address = format!("{}/{path}", packaged_origin(&self.scheme));
        self.perform(|view| view.load_url(&address))
    }

    fn error(&self, detail: &str) -> bool {
        engine::push(&self.events, "error", "", detail);
        false
    }

    fn dispatch_requests(&self) {
        let Some(bridge) = self.bridge.as_ref().filter(|bridge| bridge.has_pending()) else {
            return;
        };
        let address = self
            .inner
            .borrow()
            .as_ref()
            .and_then(|view| view.webview.url().ok());
        if let Some(address) = address {
            bridge.dispatch(&address, |script| {
                self.perform(|view| view.evaluate_script(script));
            });
        }
    }
}

pub(crate) fn load_html(browser: WebViewHandle, html: Rc<str>) -> bool {
    browser.load(browser.assets.inline(&html))
}

pub(crate) fn load_page(browser: WebViewHandle, path: Rc<str>) -> bool {
    match browser.assets.page(&path) {
        Some(path) => browser.load(&path),
        None => browser.error("WebView page must name a packaged HTML asset"),
    }
}

pub(crate) fn load_url(browser: WebViewHandle, url: Rc<str>) -> bool {
    if !is_http(&url) {
        return browser.error("WebView URL must use HTTP or HTTPS");
    }
    browser.perform(|view| view.load_url(&url))
}

pub(crate) fn evaluate_script(browser: WebViewHandle, script: Rc<str>) -> bool {
    browser.perform(|view| view.evaluate_script(&script))
}

pub(crate) fn queue_script(browser: &Browser, script: Rc<str>) -> bool {
    if browser.inner.borrow().is_none() {
        return false;
    }
    browser.scripts.borrow_mut().enqueue(script);
    true
}

pub(crate) fn on_request(browser: &Browser, handler: Handler) -> bool {
    if browser.inner.borrow().is_none() {
        return false;
    }
    let Some(bridge) = &browser.bridge else {
        return false;
    };
    bridge.set_handler(handler);
    true
}

pub(crate) fn focus(browser: WebViewHandle) -> bool {
    let visible = browser
        .inner
        .borrow()
        .as_ref()
        .is_some_and(|view| view.pixels.is_some());
    visible && browser.perform(WebView::focus)
}

pub(crate) fn focus_parent(browser: WebViewHandle) -> bool {
    browser.perform(WebView::focus_parent)
}

pub(crate) fn poll_events(browser: WebViewHandle) -> Rc<Vec<engine::Event>> {
    engine::drain(&browser.events)
}

pub(crate) fn close(browser: WebViewHandle) {
    let open = browser.inner.borrow().is_some();
    if open {
        browser.detach();
        if let Some(window) = browser.window.upgrade() {
            window.borrow_mut().children.remove(&browser.id);
        }
    }
}

impl ChildView for Browser {
    fn place(&self, [x, y, width, height]: [u32; 4], visible: bool) {
        engine::pump();
        let mut inner = self.inner.borrow_mut();
        let Some(mounted) = inner.as_mut() else {
            return;
        };
        let target = (visible && width > 0 && height > 0)
            .then(|| mounted.requested.unwrap_or((x as i32, y as i32, width, height)));
        if let Err(error) = mounted.place(target) {
            self.error(&error.to_string());
        }
        drop(inner);
        if target.is_some() {
            let scripts = self.scripts.borrow_mut().take_ready();
            for script in scripts {
                self.perform(|view| view.evaluate_script(&script));
            }
            self.dispatch_requests();
        }
    }

    fn detach(&self) {
        self.inner.borrow_mut().take();
        self.events.borrow_mut().clear();
        *self.scripts.borrow_mut() = Default::default();
        if let Some(bridge) = &self.bridge {
            bridge.clear();
        }
    }
}
