import { uuidDependency } from "../rust/uuid-runtime.js";
import { windowDependencies } from "./window.js";

export const browserRuntime = (name) => ({
  module: `jayess_${name.replaceAll("-", "_")}`,
  source: new URL(`../rust/runtime/${name}.rs`, import.meta.url),
});

export const browserDependencies = [
  ...windowDependencies,
  { name: "http", alias: "jayess_browser_http", location: { version: "=1.6.0" }, support: [
    "webview-assets", "webview-byte-range", "webview-scripts", "webview-ipc",
    "webview-ipc-origin", "webview-ipc-script", "webgui-chrome",
  ].map(browserRuntime) },
  { name: "percent-encoding", alias: "jayess_webview_percent", location: { version: "=2.3.2" } },
  { name: "serde_json", alias: "jayess_webview_json", location: { version: "=1.0.157" } },
  uuidDependency,
];

export const managedWindowSupport = ["browser-window", "webgui-options", "webgui-opacity"].map(browserRuntime);
export const managedWindowDependencies = [
  { name: "windows-sys", alias: "jayess_webgui_win32", target: "cfg(windows)",
    location: { version: "=0.61.2", features: ["Win32_Foundation", "Win32_UI_Shell", "Win32_UI_WindowsAndMessaging"] } },
  { name: "x11rb", alias: "jayess_webgui_x11", target: 'cfg(target_os = "linux")',
    location: { version: "=0.13.2" } },
  { name: "objc2-app-kit", alias: "jayess_webgui_app_kit", target: 'cfg(target_os = "macos")',
    location: { version: "=0.3.2", "default-features": false, features: ["NSResponder", "NSView", "NSWindow", "objc2-core-foundation"] } },
];
