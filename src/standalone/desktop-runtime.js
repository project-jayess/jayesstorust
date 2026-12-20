import { join, mutable, push } from "jayess:array";
import { runtimeDesktopValues } from "./runtime-desktop-values.js";
import { emitWindowRuntime } from "./window-members.js";
import { windowTimerRuntime } from "./window-timer-runtime.js";
import { runtimeClipboard } from "./runtime-clipboard.js";
import { runtimeDialog } from "./runtime-dialog.js";
import { emitWebviewRuntime } from "./webview-members.js";
import { emitBrowserWindowRuntime, emitWebguiRuntime } from "./webgui-members.js";
import { emitMediaRuntime } from "./media-members.js";

export function emitDesktopRuntime(native, timers) {
  const parts = mutable([""]);
  var desktop = false;
  for (const loaded of native.runtimeCrates) {
    if (loaded.name === "winit") {
      push(parts, emitWindowRuntime());
      push(parts, windowTimerRuntime(timers));
      desktop = true;
    }
    if (loaded.name === "arboard") { push(parts, runtimeClipboard); desktop = true; }
    if (loaded.name === "rfd") { push(parts, runtimeDialog); desktop = true; }
    if (loaded.name === "browser-window") { push(parts, emitBrowserWindowRuntime()); }
    if (loaded.name === "cef") { push(parts, emitWebguiRuntime("cef")); desktop = true; }
    if (loaded.name === "wry") {
      push(parts, emitWebviewRuntime());
      push(parts, emitWebguiRuntime("webgui"));
      desktop = true;
    }
    if (loaded.name === "native-media") { push(parts, emitMediaRuntime()); desktop = true; }
  }
  if (desktop) { push(parts, runtimeDesktopValues); }
  return join(parts, "");
}
