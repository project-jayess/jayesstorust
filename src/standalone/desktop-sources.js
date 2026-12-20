import { desktop_sources } from "rust:jayess_desktop_sources";
import { join, mutable, push } from "jayess:array";
import { desktopCrateAliases } from "./desktop-crate-aliases.js";

export function emitDesktopSources(native) {
  const parts = mutable([desktopCrateAliases(native)]);
  for (const loaded of native.runtimeCrates) {
    push(parts, desktop_sources(loaded.name));
    if (loaded.name === "winit") {
      push(parts, "use runtime::{window_timer_timeout as jayess_window_timer_timeout, window_dispatch_timers as jayess_window_dispatch_timers};\n");
    }
  }
  return join(parts, "");
}
