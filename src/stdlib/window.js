import { functionType, nullable, recordType, sequenceType } from "../semantic/value-types.js";
import { windowCallbackBuiltins } from "./window-callbacks.js";
import { windowEvent as event } from "./window-event-type.js";

const runtime = (name, file) => ({ module: name, source: new URL(`../rust/runtime/${file}.rs`, import.meta.url) });
const dependencies = [
  {
    name: "winit", alias: "winit", location: { version: "=0.30.13" },
    support: [
      runtime("jayess_window", "window"),
      runtime("jayess_window_loop", "window-loop"),
      runtime("jayess_window_event", "window-event"),
      runtime("jayess_window_input", "window-input"),
      runtime("jayess_desktop_launch", "desktop-launch"),
      runtime("jayess_window_link", "window-link"),
      runtime("jayess_window_dispatch", "window-dispatch"),
      runtime("jayess_window_callbacks", "window-callbacks"),
      runtime("jayess_window_children", "window-children"),
      runtime("jayess_window_frame_schedule", "window-frame-schedule"),
      runtime("jayess_window_pacing", "window-pacing"),
      runtime("jayess_window_render_queue", "window-render-queue"),
      runtime("jayess_window_renderer", "window-renderer"),
    ],
  },
  {
    name: "softbuffer", alias: "softbuffer", location: { version: "=0.4.8" },
    support: [
      runtime("jayess_window_frame", "window-frame"),
      runtime("jayess_window_pixels", "window-pixels"),
    ],
  },
];

export const windowDependencies = dependencies;

const window = "nativeWindow";
const string = "string";
const number = "number";
const bool = "boolean";
const createOptions = { projectedFields: [
  { name: "title", type: string }, { name: "width", type: number }, { name: "height", type: number },
  { name: "frame", type: bool, default: { kind: "boolean", value: true } },
] };
const native = (symbol, parameterTypes, returnType = "null") => ({
  rustPath: `crate::jayess_window::${symbol}`, dependencies, parameterTypes, returnType,
});
const batch = sequenceType(event);
const callbacks = windowCallbackBuiltins({ native, window, event, batch });
const pacing = (name, parameters, result) => ({
  ...native(name, parameters, result), rustPath: `crate::jayess_window_pacing::${name}`,
});

export const windowBuiltins = new Map([
  ["create", native("create", [createOptions], window)],
  ["show", native("show", [window])],
  ["hide", native("hide", [window])],
  ["frame", native("frame", [window, bool])],
  ["close", native("close", [window])],
  ["requestClose", native("request_close", [window])],
  ["shouldClose", native("should_close", [window], bool)],
  ["isClosing", native("should_close", [window], bool)],
  ["present", native("present", [window, "bytes", number, number])],
  ["requestRender", native("request_render", [window, "bytes", number, number])],
  ["width", native("width", [window], number)],
  ["height", native("height", [window], number)],
  ["setFullscreen", native("set_fullscreen", [window, bool], bool)],
  ["isFullscreen", native("is_fullscreen", [window], bool)],
  ["scaleFactor", native("scale_factor", [window], number)],
  ["setTitle", native("set_title", [window, string])],
  ["pollEvent", native("poll_event", [window], nullable(event))],
  ["pollEvents", native("poll_events", [window], batch)],
  ["dispatchEvents", {
    ...callbacks.dispatch,
    overloads: new Map([[2, {
      ...native("dispatch_events", [window, functionType([event], "null")], batch),
      rustPath: "crate::jayess_window_dispatch::dispatch_events",
    }]]),
  }],
  ...callbacks.entries,
  ["setFps", pacing("set_fps", [window, number])],
  ["currentFps", pacing("current_fps", [window], number)],
  ["measuredFps", pacing("measured_fps", [window], number)],
  ["presentationStats", {
    ...native("stats", [window], recordType([["frames", number], ["cachedPresents", number]])),
    rustPath: "crate::jayess_window_render_queue::stats",
  }],
  ["waitEvent", native("wait_event", [window, number], nullable(event))],
  ["run", native("run", [window])],
  ["openLink", {
    ...native("open_link", [string], bool),
    rustPath: "crate::jayess_window_link::open_link",
  }],
  ["executeLink", {
    ...native("execute_link", [string], bool),
    rustPath: "crate::jayess_window_link::execute_link",
  }],
]);
