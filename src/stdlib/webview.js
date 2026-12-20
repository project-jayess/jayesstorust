import { nullable, recordType, sequenceType } from "../semantic/value-types.js";
import { browserDependencies, browserRuntime } from "./browser-support.js";

export const webviewDependencies = [
  ...browserDependencies,
  {
    name: "wry", alias: "jayess_wry",
    location: { version: "=0.58.2", "default-features": false, features: ["os-webview", "x11"] },
    support: ["webview", "webview-engine", "webview-layout"].map(browserRuntime),
  },
  { name: "gtk", alias: "jayess_webview_gtk", location: { version: "=0.19.0" }, target: 'cfg(target_os = "linux")' },
];
const browser = "nativeWebView";
const native = (symbol, parameterTypes, returnType = "boolean") => ({
  rustPath: `crate::jayess_webview::${symbol}`, dependencies: webviewDependencies, parameterTypes, returnType,
});
const event = recordType([["type", "string"], ["url", "string"], ["detail", "string"]]);
const bounds = recordType(["x", "y", "width", "height"].map((field) => [field, "number"]));

export const webviewBuiltins = new Map([
  ["create", {
    ...native("create", ["nativeWindow", "string"], browser),
    overloads: new Map([[3, native("create_with_assets", ["nativeWindow", "string", { recordEntries: "webAsset" }], browser)]]),
  }],
  ["packAsset", {
    ...native("pack_asset", ["string"], "webAsset"),
    rustPath: "crate::jayess_webview_assets::pack_asset",
    assetArgument: { index: 0, kind: "web" },
  }],
  ["id", native("id", [nullable(browser)], "string")],
  ["find", native("find", ["nativeWindow", "string"], nullable(browser))],
  ["bounds", native("bounds", [browser], bounds)],
  ["setBounds", native("set_bounds", [browser, "number", "number", "number", "number"])],
  ["loadHtml", native("load_html", [browser, "string"])],
  ["loadPage", native("load_page", [browser, "string"])],
  ["loadUrl", native("load_url", [browser, "string"])],
  ["evaluateScript", native("evaluate_script", [browser, "string"])],
  ["focus", native("focus", [browser])],
  ["focusParent", native("focus_parent", [browser])],
  ["pollEvents", native("poll_events", [browser], sequenceType(event))],
  ["close", native("close", [browser], "null")],
]);
