import { split } from "jayess:string";
import { push } from "jayess:array";
import { cargoDependency, featureList } from "./cargo-dependencies.js";

const linux = 'cfg(target_os = "linux")';
const mac = 'cfg(target_os = "macos")';
const win = "cfg(windows)";
const windowsVersion = "=0.62.2";

function crate(key, name, alias, version, target = "", features = "", defaultFeatures = true) {
  return { key, name, alias, version, target, features, defaultFeatures };
}

function desktopCrates() {
  return [
    crate("winit", "winit", "winit", "=0.30.13"),
    crate("softbuffer", "softbuffer", "softbuffer", "=0.4.8"),
    crate("arboard", "arboard", "jayess_arboard", "=3.7.0", "", "", false),
    crate("rfd", "rfd", "jayess_rfd", "=0.18.0", 'cfg(any(target_os = "windows", target_os = "macos"))', "", false),
    crate("rfd", "rfd", "jayess_rfd", "=0.18.0", linux, "xdg-portal", false),
    crate("wry", "wry", "jayess_wry", "=0.58.2", "", "os-webview x11", false),
    crate("wry", "gtk", "jayess_webview_gtk", "=0.19.0", linux),
    crate("browser-http", "http", "jayess_browser_http", "=1.6.0"),
    crate("browser-http", "percent-encoding", "jayess_webview_percent", "=2.3.2"),
    crate("browser-http", "serde_json", "jayess_webview_json", "=1.0.157"),
    crate("browser-http", "uuid", "jayess_uuid", "=1.18.1", "", "v4"),
    crate("browser-window", "windows-sys", "jayess_webgui_win32", "=0.61.2", win,
      "Win32_Foundation Win32_UI_Shell Win32_UI_WindowsAndMessaging"),
    crate("browser-window", "x11rb", "jayess_webgui_x11", "=0.13.2", linux),
    crate("browser-window", "objc2-app-kit", "jayess_webgui_app_kit", "=0.3.2", mac,
      "NSResponder NSView NSWindow objc2-core-foundation", false),
    crate("cef", "cef", "jayess_cef_native", "=158.1.1", "", "resources linux-x11", false),
    crate("cef", "cef-dll-sys", "jayess_cef_sys", "=158.1.1", win, "", false),
    crate("cef", "cef-dll-sys", "jayess_cef_sys", "=158.1.1", mac, "sandbox", false),
    crate("cef", "objc2", "jayess_cef_objc2", "=0.6.4", mac),
    crate("cef", "objc2-app-kit", "jayess_webgui_app_kit", "=0.3.2", mac, "NSApplication NSEvent", false),
    crate("cef", "tempfile", "jayess_cef_tempfile", "=3.27.0"),
    crate("native-media", "windows", "jayess_windows", windowsVersion, win,
      "Win32_Foundation Win32_Graphics_Dxgi_Common Win32_Graphics_Imaging Win32_Media_MediaFoundation Win32_System_Com"),
    crate("native-media", "windows-core", "windows_core", windowsVersion, win),
    crate("native-media", "gstreamer", "gst", "=0.25.3", linux),
    crate("native-media", "gstreamer-app", "gst_app", "=0.25.2", linux),
    crate("native-media", "gstreamer-video", "gst_video", "=0.25.2", linux),
  ];
}

export function desktopCrateAlias(name, target) {
  for (const entry of desktopCrates()) {
    if (entry.name === name && entry.target === target) { return entry.alias; }
  }
  return "";
}

export function registerDesktopCrate(native, key) {
  var alias = "";
  for (const entry of desktopCrates()) {
    if (entry.key !== key) { continue; }
    const features = featureList();
    if (entry.features !== "") { for (const feature of split(entry.features, " ")) { push(features, feature); } }
    const registered = cargoDependency(native, { packageName: entry.name, path: "", version: entry.version,
      defaultFeatures: entry.defaultFeatures, features }, entry.alias, entry.target);
    if (registered === "") { return ""; }
    if (alias === "") { alias = registered; }
  }
  if (key === "native-media") { native.rustAwareResolver = true; }
  return alias === "" ? null : alias;
}
