import { recordType, sequenceType } from "../semantic/value-types.js";
import { sceneMarkupRuntime } from "./skia-scene.js";
import { windowDependencies } from "./window.js";

const runtime = (name) => ({
  module: `jayess_${name.replaceAll("-", "_")}`,
  source: new URL(`../rust/runtime/${name}.rs`, import.meta.url),
});
const dependencies = [
  ...windowDependencies, ...sceneMarkupRuntime.dependencies,
  {
    name: "wry", alias: "jayess_wry",
    location: { version: "=0.58.2", "default-features": false, features: ["os-webview", "x11"] },
    support: ["webview", "webview-assets", "webview-engine", "webview-layout"].map(runtime),
  },
  { name: "gtk", alias: "jayess_webview_gtk", location: { version: "=0.19.0" }, target: 'cfg(target_os = "linux")' },
  { name: "percent-encoding", alias: "jayess_webview_percent", location: { version: "=2.3.2" } },
];
const browser = "nativeWebView";
const native = (symbol, parameterTypes, returnType = "boolean") => ({
  rustPath: `crate::jayess_webview::${symbol}`, dependencies, parameterTypes, returnType,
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
  ["id", native("id", [browser], "string")],
  ["bounds", native("bounds", [browser], bounds)],
  ["loadHtml", native("load_html", [browser, "string"])],
  ["loadPage", native("load_page", [browser, "string"])],
  ["loadUrl", native("load_url", [browser, "string"])],
  ["evaluateScript", native("evaluate_script", [browser, "string"])],
  ["focus", native("focus", [browser])],
  ["focusParent", native("focus_parent", [browser])],
  ["pollEvents", native("poll_events", [browser], sequenceType(event))],
  ["close", native("close", [browser], "null")],
]);
