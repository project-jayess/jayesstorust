import { join, mutable } from "jayess:array";
import { desktopMembers, desktopOperation as op, emitDesktopAdapters } from "./desktop-adapters.js";
import { runtimeWebgui } from "./runtime-webgui.js";
import { runtimeBrowserRenderer } from "./runtime-browser-renderer.js";
import { emitWebguiOptions } from "./runtime-webgui-options.js";
import { addTypedMember } from "./typed-member.js";
import { browserCrates } from "./webview-members.js";

function operations(name) {
  return [
    op("open", join([name, "::open"], ""), "webguiWindow", "string webguiOptions", 1),
    op("load", join([name, "::load_html"], ""), "webguiWindow", "string webguiOptions", 1),
    op("loadDir", "", "webguiWindow", "string string|record? webguiOptions", 1),
  ];
}

export function webguiMembers(name = "webgui") {
  const crates = browserCrates(name === "cef" ? "cef" : "wry");
  const members = desktopMembers(name, operations(name), crates);
  if (name === "webgui") {
    addTypedMember(members, "webview", "packAsset", "webAsset", mutable(["string"]), 1, crates);
  }
  return members;
}

export function emitBrowserWindowRuntime() {
  return join([emitWebguiOptions(), runtimeWebgui, runtimeBrowserRenderer], "");
}

export function emitWebguiRuntime(name) {
  return join([emitDesktopAdapters(name, operations(name)),
    `pub fn ${name}_load_packed(args: Vec<V>) -> V {
    load_packed_browser(args, "${name}.load", crate::jayess_${name}::load_bundle)
}\n`], "");
}

export function webguiExitLoop(native) {
  if (hasCef(native)) {
    return "        crate::jayess_browser_window::run_pending(crate::jayess_cef_process::pump);\n        crate::jayess_cef_process::shutdown();\n";
  }
  for (const loaded of native.runtimeCrates) {
    if (loaded.name === "wry") { return "        crate::jayess_browser_window::run_pending(|| {});\n"; }
  }
  return "";
}

export function hasCef(native) {
  for (const loaded of native.runtimeCrates) { if (loaded.name === "cef") { return true; } }
  return false;
}
