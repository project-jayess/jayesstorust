import { browserBuiltins } from "./webgui.js";
import { browserDependencies, browserRuntime } from "./browser-support.js";

const dependencies = [
  ...browserDependencies,
  { name: "tempfile", alias: "jayess_cef_tempfile", location: { version: "=3.27.0" } },
  { name: "cef", alias: "jayess_cef_native", location: {
    version: "=158.1.1", "default-features": false, features: ["resources", "linux-x11"],
  } },
  { name: "cef-dll-sys", alias: "jayess_cef_sys", target: "cfg(windows)", location: { version: "=158.1.1", "default-features": false } },
  { name: "cef-dll-sys", alias: "jayess_cef_sys", target: 'cfg(target_os = "macos")',
    location: { version: "=158.1.1", "default-features": false, features: ["sandbox"] } },
  { name: "objc2", alias: "jayess_cef_objc2", target: 'cfg(target_os = "macos")', location: { version: "=0.6.4" } },
  { name: "objc2-app-kit", alias: "jayess_webgui_app_kit", target: 'cfg(target_os = "macos")',
    location: { version: "=0.3.2", "default-features": false, features: ["NSApplication", "NSEvent"] } },
];

export const cefBuiltins = browserBuiltins("cef", dependencies, [
  "cef", "cef-process", "cef-bootstrap", "cef-renderer", "cef-client", "cef-resources", "cef-child",
  "cef-macos-launch", "cef-macos-app", "cef-macos-view",
].map(browserRuntime));
