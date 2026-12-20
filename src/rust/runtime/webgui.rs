use crate::jayess_browser_window::{
    self as managed, Bundle, OnRequest, RunScript, WebWindow, MISSING_INDEX,
};
use crate::jayess_webgui_options::Options;
use crate::jayess_webview::{self as browser, WebViewHandle};
use crate::jayess_webview_assets::{pack_asset, Asset};
use crate::jayess_webview_ipc::Source;
use crate::jayess_window as window;
use crate::jayess_window_link::is_http;
use std::rc::Rc;

pub(crate) fn open_default(url: Rc<str>) -> WebWindow {
    open(url, Options::default())
}

pub(crate) fn open(url: Rc<str>, options: Options) -> WebWindow {
    if !is_http(&url) {
        fail("open", "WebView URL must use HTTP or HTTPS");
    }
    launch("open", options, Vec::new(), Source::Url(&url), |view| {
        browser::load_url(view, url.clone())
    })
}

pub(crate) fn load_html_default(html: Rc<str>) -> WebWindow {
    load_html(html, Options::default())
}

pub(crate) fn load_html(html: Rc<str>, options: Options) -> WebWindow {
    launch("load", options, Vec::new(), Source::Packaged, |view| {
        browser::load_html(view, html)
    })
}

pub(crate) fn load_bundle_default(bundle: Bundle) -> WebWindow {
    load_bundle(bundle, Options::default())
}

pub(crate) fn load_bundle((entry, files): Bundle, options: Options) -> WebWindow {
    let assets = files
        .into_iter()
        .map(|(key, file)| (key, pack_asset(file)))
        .collect();
    launch(
        "load",
        options,
        assets,
        Source::Packaged,
        |view| match entry {
            Some(page) => browser::load_page(view, Rc::from(page)),
            None => browser::load_html(view, Rc::from(MISSING_INDEX)),
        },
    )
}

fn launch(
    operation: &str,
    options: Options,
    assets: Vec<(&str, Rc<Asset>)>,
    source: Source<'_>,
    load: impl FnOnce(WebViewHandle) -> bool,
) -> WebWindow {
    let host = managed::create(options).unwrap_or_else(|detail| fail(operation, &detail));
    let view = browser::create_browser(host.clone(), Rc::from("page"), assets, Some(source));
    if !load(view.clone()) {
        let detail = browser::poll_events(view).iter().find_map(|event| {
            let (kind, _, detail) = &*event.borrow();
            (kind.as_ref() == "error").then(|| detail.clone())
        });
        window::close(host);
        fail(
            operation,
            detail
                .as_deref()
                .unwrap_or("Could not load the initial page"),
        );
    }
    managed::show(host.clone());
    let browser = Rc::downgrade(&view);
    let script_target = browser.clone();
    let run: RunScript = Rc::new(move |script| {
        script_target
            .upgrade()
            .is_some_and(|view| browser::queue_script(&view, script))
    });
    let on_request: OnRequest = Rc::new(move |handler| {
        browser
            .upgrade()
            .is_some_and(|view| browser::on_request(&view, handler))
    });
    managed::handle(host, run, on_request)
}

fn fail(operation: &str, detail: &str) -> ! {
    managed::fail("webgui", operation, detail)
}
