import { join, push } from "jayess:array";
import { desktopMembers, desktopOperation as op, emitDesktopAdapters } from "./desktop-adapters.js";
import { windowCrates } from "./window-members.js";
import { runtimeWebview } from "./runtime-webview.js";

function operations() {
  return [
    op("create", "", "webview", "window string record|dictionary", 2),
    op("packAsset", "", "webAsset", "string"),
    op("id", "webview::id", "string", "optionalWebview"),
    op("find", "webview::find", "optionalWebview", "window string"),
    op("bounds", "webview::bounds", "bounds", "webview"),
    op("setBounds", "webview::set_bounds", "boolean", "webview number number number number"),
    op("loadHtml", "webview::load_html", "boolean", "webview string"),
    op("loadPage", "webview::load_page", "boolean", "webview string"),
    op("loadUrl", "webview::load_url", "boolean", "webview string"),
    op("evaluateScript", "webview::evaluate_script", "boolean", "webview string"),
    op("focus", "webview::focus", "boolean", "webview"),
    op("focusParent", "webview::focus_parent", "boolean", "webview"),
    op("pollEvents", "webview::poll_events", "webEvents", "webview"),
    op("close", "webview::close", "null", "webview"),
  ];
}

export function webviewCrates() {
  return browserCrates("wry");
}

export function browserCrates(engine) {
  const crates = windowCrates();
  push(crates, "browser-http");
  push(crates, "browser-window");
  push(crates, engine);
  return crates;
}

export function webviewMembers() { return desktopMembers("webview", operations(), webviewCrates()); }

export function emitWebviewRuntime() { return join([runtimeWebview, emitDesktopAdapters("webview", operations())], ""); }
