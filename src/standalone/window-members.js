import { mutable, join } from "jayess:array";
import { desktopOperation as op, desktopMembers, emitDesktopAdapters } from "./desktop-adapters.js";
import { runtimeWindow } from "./runtime-window.js";
import { runtimeWindowEvents } from "./runtime-window-events.js";
import { runtimeWindowCallbacks } from "./runtime-window-callbacks.js";

export function windowCrates() {
  return mutable(["winit", "softbuffer"]);
}

function windowOperations() {
  return [
    op("create", "", "window", "windowSettings"),
    op("show", "window::show", "null", "window"),
    op("hide", "window::hide", "null", "window"),
    op("frame", "window::frame", "null", "window boolean"),
    op("close", "", "null", "window"),
    op("requestClose", "window::request_close", "null", "window"),
    op("shouldClose", "window::should_close", "boolean", "window"),
    op("isClosing", "window::should_close", "boolean", "window"),
    op("present", "window::present", "null", "window bytes number number"),
    op("requestRender", "window::request_render", "null", "window bytes number number"),
    op("width", "window::width", "number", "window"),
    op("height", "window::height", "number", "window"),
    op("setFullscreen", "window::set_fullscreen", "boolean", "window boolean"),
    op("isFullscreen", "window::is_fullscreen", "boolean", "window"),
    op("scaleFactor", "window::scale_factor", "number", "window"),
    op("setTitle", "window::set_title", "null", "window string"),
    op("pollEvent", "window::poll_event", "windowEvent", "window"),
    op("pollEvents", "window::poll_events", "windowEvents", "window"),
    op("waitEvent", "window::wait_event", "windowEvent", "window number"),
    op("dispatchEvents", "", "windowEvents", "window function", 1),
    op("addEventListener", "", "function", "window string function"),
    op("removeEventListener", "", "number", "window string function"),
    op("requestFrame", "", "number", "window function"),
    op("cancelFrame", "", "boolean", "window number"),
    op("runFrame", "window_callbacks::dispatch_registered", "windowEvents", "window"),
    op("setFps", "window_pacing::set_fps", "null", "window number"),
    op("currentFps", "window_pacing::current_fps", "number", "window"),
    op("measuredFps", "window_pacing::measured_fps", "number", "window"),
    op("presentationStats", "window_render_queue::stats", "presentationStats", "window"),
    op("run", "", "null", "window"),
    op("openLink", "window_link::open_link", "boolean", "string"),
    op("executeLink", "window_link::execute_link", "boolean", "string"),
  ];
}

export function windowMembers() { return desktopMembers("window", windowOperations(), windowCrates()); }

export function emitWindowRuntime() {
  return join([runtimeWindow, runtimeWindowEvents, runtimeWindowCallbacks,
    emitDesktopAdapters("window", windowOperations())], "");
}
