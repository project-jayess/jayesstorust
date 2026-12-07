import { functionType, nullable, recordType, sequenceType } from "../semantic/value-types.js";
import { skiaDependency } from "./skia.js";
import { windowCallbackBuiltins } from "./window-callbacks.js";

const runtime = (name, file) => ({ module: name, source: new URL(`../rust/runtime/${file}.rs`, import.meta.url) });
const dependencies = [
  skiaDependency,
  {
    name: "winit", alias: "winit", location: { version: "=0.30.13" },
    support: [
      runtime("jayess_window", "window"),
      runtime("jayess_window_loop", "window-loop"),
      runtime("jayess_window_event", "window-event"),
      runtime("jayess_window_dispatch", "window-dispatch"),
      runtime("jayess_window_callbacks", "window-callbacks"),
      runtime("jayess_window_render_queue", "window-render-queue"),
    ],
  },
  {
    name: "softbuffer", alias: "softbuffer", location: { version: "=0.4.8" },
    support: runtime("jayess_window_frame", "window-frame"),
  },
];

const window = "nativeWindow";
const string = "string";
const number = "number";
const bool = "boolean";
const createOptions = { projectedFields: [
  { name: "title", type: string }, { name: "width", type: number }, { name: "height", type: number },
  { name: "frame", type: bool, default: { kind: "boolean", value: true } },
] };
const event = recordType([
  ["type", string], ["width", nullable(number)], ["height", nullable(number)],
  ["scaleFactor", nullable(number)], ["x", nullable(number)], ["y", nullable(number)],
  ["key", nullable(string)], ["button", nullable(string)],
]);

const native = (symbol, parameterTypes, returnType = "null") => ({
  rustPath: `crate::jayess_window::${symbol}`, dependencies, parameterTypes, returnType,
});
const batch = sequenceType(event);
const callbacks = windowCallbackBuiltins({ native, window, event, batch });

export const windowBuiltins = new Map([
  ["create", native("create", [createOptions], window)],
  ["show", native("show", [window])],
  ["hide", native("hide", [window])],
  ["frame", native("frame", [window, bool])],
  ["close", native("close", [window])],
  ["requestClose", native("request_close", [window])],
  ["shouldClose", native("should_close", [window], bool)],
  ["isClosing", native("should_close", [window], bool)],
  ["present", native("present", [window, "rasterSurface"])],
  ["requestRender", native("request_render", [window, "rasterSurface"])],
  ["width", native("width", [window], number)],
  ["height", native("height", [window], number)],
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
  ["waitEvent", native("wait_event", [window, number], nullable(event))],
  ["run", native("run", [window])],
]);
