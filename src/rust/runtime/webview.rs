use crate::jayess_skia_raster::RasterSurface;
use crate::jayess_webview_assets::{Asset, Assets};
use crate::jayess_webview_engine::{self as engine, Queue};
use crate::jayess_webview_layout::{placement, Mounted};
use crate::jayess_window::{WindowHandle, WindowState};
use crate::jayess_window_children::ChildView;
use jayess_wry::WebView;
use std::{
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
    let webview = engine::build(&native, scheme.clone(), assets.clone(), events.clone())
        .unwrap_or_else(|error| panic!("Jayess WebView: {error}"));
    let browser = Rc::new(Browser {
        id: id.clone(),
        window: Rc::downgrade(&window),
        scheme,
        assets,
        events,
        inner: RefCell::new(Some(Mounted {
            webview,
            pixels: None,
        })),
    });
    window.borrow_mut().children.insert(id, browser.clone());
    browser
}

pub(crate) fn id(browser: WebViewHandle) -> Rc<str> {
    browser.id.clone()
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
        let address = if cfg!(windows) {
            format!("https://{}.app/{path}", self.scheme)
        } else {
            format!("{}://app/{path}", self.scheme)
        };
        self.perform(|view| view.load_url(&address))
    }

    fn error(&self, detail: &str) -> bool {
        engine::push(&self.events, "error", "", detail);
        false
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
    if !engine::is_http(&url) {
        return browser.error("WebView URL must use HTTP or HTTPS");
    }
    browser.perform(|view| view.load_url(&url))
}

pub(crate) fn evaluate_script(browser: WebViewHandle, script: Rc<str>) -> bool {
    browser.perform(|view| view.evaluate_script(&script))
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
    fn place(&self, scene: Option<&RasterSurface>, size: [u32; 2]) {
        engine::pump();
        let target = scene.and_then(|scene| placement(scene, &self.id, size));
        let mut inner = self.inner.borrow_mut();
        let Some(mounted) = inner.as_mut() else {
            return;
        };
        if let Err(error) = mounted.place(target) {
            self.error(&error.to_string());
        }
    }

    fn detach(&self) {
        self.inner.borrow_mut().take();
        self.events.borrow_mut().clear();
    }
}
