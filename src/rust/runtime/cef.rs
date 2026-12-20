#[cfg(not(any(all(windows, target_env = "msvc"), target_os = "linux", target_os = "macos")))]
compile_error!("jayess:cef supports Windows MSVC, Linux X11 and macOS desktop applications");

use crate::jayess_browser_window::{
    self as managed, Bundle, OnRequest, RunScript, WebWindow, MISSING_INDEX,
};
use crate::jayess_cef_child::{self, Mounted};
use crate::jayess_cef_client::{CefClient, Events};
use crate::jayess_cef_process;
use crate::jayess_cef_renderer::INITIAL_SCRIPT;
use crate::jayess_cef_resources::AssetsHandler;
use crate::jayess_webgui_options::Options;
use crate::jayess_webview_assets::{pack_asset, Assets};
use crate::jayess_webview_ipc::{Bridge, Source};
use crate::jayess_window::{self as window, WindowHandle};
use crate::jayess_window_link::is_http;
use jayess_cef_native::{self as cef, CefString, ImplDictionaryValue, ImplRequestContext};
use std::{
    cell::Cell,
    rc::Rc,
    sync::Arc,
};

enum Page {
    Url(Rc<str>),
    Inline(Rc<str>),
    Bundled(Bundle),
}

pub(crate) fn open_default(url: Rc<str>) -> WebWindow {
    open(url, Options::default())
}
pub(crate) fn load_html_default(html: Rc<str>) -> WebWindow {
    load_html(html, Options::default())
}
pub(crate) fn load_bundle_default(bundle: Bundle) -> WebWindow {
    load_bundle(bundle, Options::default())
}

pub(crate) fn open(url: Rc<str>, options: Options) -> WebWindow {
    if !is_http(&url) {
        managed::fail("cef", "open", "URL must use HTTP or HTTPS");
    }
    launch("open", Page::Url(url), options)
}
pub(crate) fn load_html(html: Rc<str>, options: Options) -> WebWindow {
    launch("load", Page::Inline(html), options)
}
pub(crate) fn load_bundle(bundle: Bundle, options: Options) -> WebWindow {
    launch("load", Page::Bundled(bundle), options)
}

fn launch(operation: &str, page: Page, options: Options) -> WebWindow {
    jayess_cef_process::initialize()
        .unwrap_or_else(|error| managed::fail("cef", operation, &error));
    let window =
        managed::create(options).unwrap_or_else(|error| managed::fail("cef", operation, &error));
    let child = match attach(&window, page) {
        Ok(child) => child,
        Err(error) => {
            window::close(window);
            managed::fail("cef", operation, &error);
        }
    };
    window
        .borrow_mut()
        .children
        .insert(Rc::from("page"), child.clone());
    managed::show(window.clone());
    let child = Rc::downgrade(&child);
    let script = child.clone();
    let run: RunScript = Rc::new(move |source| {
        script
            .upgrade()
            .filter(|child| child.alive())
            .is_some_and(|child| {
                child.scripts.borrow_mut().enqueue(source);
                true
            })
    });
    let on_request: OnRequest = Rc::new(move |handler| {
        child
            .upgrade()
            .filter(|child| child.alive())
            .is_some_and(|child| {
                child.bridge.as_ref().is_some_and(|bridge| {
                    bridge.set_handler(handler);
                    true
                })
            })
    });
    managed::handle(window, run, on_request)
}

fn attach(window: &WindowHandle, page: Page) -> Result<Rc<Mounted>, String> {
    let domain = format!("jayess-cef-{}.invalid", jayess_uuid::Uuid::new_v4());
    let packaged = format!("https://{domain}");
    let (assets, address, local) = match page {
        Page::Url(url) => (Assets::new(Vec::new()), url.to_string(), false),
        Page::Inline(html) => {
            let assets = Assets::new(Vec::new());
            let address = format!("{packaged}/{}", assets.inline(&html));
            (assets, address, true)
        }
        Page::Bundled((entry, files)) => {
            let assets = Assets::new(
                files
                    .into_iter()
                    .map(|(name, file)| (name, pack_asset(file)))
                    .collect(),
            );
            let page = match entry {
                Some(entry) => assets
                    .page(entry)
                    .ok_or("CEF page must name a packaged HTML asset")?,
                None => assets.inline(MISSING_INDEX).to_owned(),
            };
            (assets, format!("{packaged}/{page}"), true)
        }
    };
    let native = window
        .borrow()
        .view
        .as_ref()
        .ok_or("Native window is closed")?
        .window
        .clone();
    let settings = jayess_cef_child::info(&native)?;
    let mut info = cef::dictionary_value_create().ok_or("Could not create CEF settings")?;
    let mut context =
        cef::request_context_create_context(Some(&cef::RequestContextSettings::default()), None)
            .ok_or("Could not create a private CEF browser context")?;
    if local
        && context.register_scheme_handler_factory(
            Some(&CefString::from("https")),
            Some(&CefString::from(domain.as_str())),
            Some(&mut AssetsHandler::new(Arc::new(assets))),
        ) == 0
    {
        return Err("Could not register the packaged CEF site".into());
    }
    let source = if local {
        Source::Packaged
    } else {
        Source::Url(&address)
    };
    let bridge = Bridge::new(source, packaged.clone(), window);
    if let Some(bridge) = &bridge {
        info.set_string(
            Some(&CefString::from(INITIAL_SCRIPT)),
            Some(&CefString::from(bridge.initialization().as_str())),
        );
    }
    let events = Arc::new(Events::default());
    let mut client = CefClient::new(events.clone());
    let browser = cef::browser_host_create_browser_sync(
        Some(&settings),
        Some(&mut client),
        Some(&CefString::from(address.as_str())),
        Some(&cef::BrowserSettings::default()),
        Some(&mut info),
        Some(&mut context),
    )
    .ok_or("Could not create a CEF browser")?;
    Ok(Rc::new(Mounted {
        browser,
        events,
        bridge,
        scripts: Default::default(),
        bounds: Cell::new([0; 4]),
        closing: Cell::new(false),
    }))
}
