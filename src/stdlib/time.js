const operation = (intrinsic, parameterTypes, returnType) => [
  intrinsic.split(".")[1], { intrinsic, parameterTypes, returnType },
];

export const timeBuiltins = new Map([
  operation("time.millis", [], "number"),
  operation("time.seconds", ["number"], "number"),
  operation("time.minutes", ["number"], "number"),
  operation("time.elapsed", ["number"], "number"),
  operation("time.formatDuration", ["number"], "string"),
]);

export const timerBuiltins = new Map([
  operation("timers.sleep", ["number"], { kind: "asyncTask", result: "null" }),
  ...timerCallbackBuiltins,
]);
import { timerCallbackBuiltins } from "./timer-callbacks.js";

