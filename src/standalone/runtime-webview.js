export const runtimeWebview = `
use crate::jayess_webview::WebViewHandle;
use crate::jayess_webview_assets::Asset as WebAsset;
use crate::jayess_webview_engine::Event as WebEvent;

fn desktop_webview(value: &V) -> WebViewHandle { native_payload(value, "nativeWebView") }
fn desktop_optionalWebview(value: &V) -> Option<WebViewHandle> {
    if matches!(value, V::Null) { None } else { Some(desktop_webview(value)) }
}

fn desktop_optionalWebview_value(value: Option<WebViewHandle>) -> V {
    value.map_or(V::Null, |browser| V::native_shared("nativeWebView", browser))
}

fn with_web_assets<T>(value: &V, use_assets: impl FnOnce(Vec<(&str, Rc<WebAsset>)>) -> T) -> T {
    desktop_options(value, |files| {
        let files = files.iter().map(|(name, value)| (name.as_str(), native_payload::<WebAsset>(value, "webAsset"))).collect();
        use_assets(files)
    })
}

pub fn webview_create(args: Vec<V>) -> V {
    desktop_call("webview.create", || with_web_assets(&arg(&args, 2), |files| {
        let browser = crate::jayess_webview::create_with_assets(desktop_window(&args[0]), desktop_string(&args[1]), files);
        V::native_shared("nativeWebView", browser)
    }))
}

fn desktop_bounds_value(bounds: Rc<RefCell<(f64, f64, f64, f64)>>) -> V {
    let (x, y, width, height) = *bounds.borrow();
    desktop_number_record(["x", "y", "width", "height"], [x, y, width, height])
}

pub fn webview_packAsset(args: Vec<V>) -> V {
    V::native_shared("webAsset", crate::jayess_webview_assets::pack_asset(desktop_asset(&args[0])))
}

fn desktop_webEvents_value(events: Rc<Vec<WebEvent>>) -> V {
    V::sequence(events.iter().map(|event| {
        let (kind, url, detail) = &*event.borrow();
        V::record(vec![("type", V::Text(kind.clone())), ("url", V::Text(url.clone())), ("detail", V::Text(detail.clone()))])
    }).collect())
}
`;
