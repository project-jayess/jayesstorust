import { requireType } from "../semantic/check-expression.js";
import { isFunctionType, isScalarStorage, nullable, recordType, taskType } from "../semantic/value-types.js";
import { typedIntrinsic } from "./typed-intrinsic.js";
import { canPassCallableArgument } from "../semantic/callable-argument.js";
import { callbackRejection } from "../semantic/task-rejections.js";
import { nativeCallbackContext } from "../semantic/native-callback-projection.js";

const token = "timerToken";
const timer = (result, rejection) => recordType([["done", taskType(nullable(result), rejection)], ["token", token]]);

function argumentTypes(type, arg, fail) {
  if (!arg) return [];
  if (type?.kind !== "array") fail(arg, "Timer callback arguments require a fixed array");
  return type.fields.map(([, field]) => field);
}

function scheduleOperation(name, arity) {
  const operation = typedIntrinsic(`timers.${name}`, arity, ([callback, delay, values], args, fail) => {
    requireType(delay, "number", args[1], "Timer durations", fail);
    const parameters = argumentTypes(values, args[2], fail);
    if (!isFunctionType(callback) || callback.parameters.length !== parameters.length ||
        !parameters.every((type, index) => canPassCallableArgument(type, callback.parameters[index]))) {
      fail(args[0], "Timer callback parameter types must match the argument array");
    }
    const result = callback.result?.kind === "asyncTask" ? callback.result.result : callback.result;
    if (!isScalarStorage(result)) fail(args[0], "Timer callbacks must return a scalar or null, directly or through an async task");
    if (!callback.storageSafe) fail(args[0], "Timer callbacks require cycle-safe captures");
    return timer(result, callbackRejection(callback));
  });
  return {
    ...operation,
    acceptsThrowingCallbacks: true,
    checkArguments([callback, delay, values], check, fail) {
      const input = values && check(values);
      const expected = nativeCallbackContext(argumentTypes(input, values, fail));
      return [check(callback, expected), check(delay, "number"), ...(values ? [input] : [])];
    },
  };
}

function schedule(name) {
  return [name, { ...scheduleOperation(name, 2), overloads: new Map([[3, scheduleOperation(name, 3)]]) }];
}

function clear(name) {
  return [name, typedIntrinsic(`timers.${name}`, 1, ([handle], [arg], fail) => {
    const fields = handle?.kind === "record" && handle.fields;
    if (fields?.[0]?.[0] !== "done" || fields[0][1]?.kind !== "asyncTask" ||
        fields[1]?.[0] !== "token" || fields[1][1] !== token || fields.length !== 2) {
      fail(arg, `timers.${name} requires a timer handle`);
    }
    return "null";
  })];
}

export const timerCallbackBuiltins = new Map([
  schedule("setTimeout"), schedule("setInterval"),
  clear("clearTimeout"), clear("clearInterval"),
  ["runNext", { intrinsic: "timers.runNext", parameterTypes: [], returnType: "boolean" }],
  ["isTimerToken", { intrinsic: "timers.isTimerToken", parameterTypes: ["any"], returnType: "boolean" }],
]);
