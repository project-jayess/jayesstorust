import { requireType } from "../semantic/check-expression.js";
import { canPassCallableArgument } from "../semantic/callable-argument.js";
import { functionType, isFunctionType, joinTypes, valueAlternatives } from "../semantic/value-types.js";
import { typedIntrinsic } from "./typed-intrinsic.js";

const task = (result) => ({ kind: "asyncTask", result });
const callbackOutcome = (type) => joinTypes(valueAlternatives(type).map((value) =>
  value?.kind === "asyncTask" ? value.result : value));

function compose(name, recovery) {
  const parameters = recovery ? ["string"] : [];
  const operation = typedIntrinsic(`async.${name}`, 2, ([source, callback], args, fail) => {
    if (source?.kind !== "asyncTask") fail(args[0], `async.${name} requires an async task`);
    if (!isFunctionType(callback) || callback.parameters.length !== parameters.length ||
        !parameters.every((type, index) => canPassCallableArgument(type, callback.parameters[index]))) {
      fail(args[1], `async.${name} requires ${recovery ? "a callback accepting a string" : "a callback with no parameters"}`);
    }
    if (!recovery) return source;
    return task(joinTypes([source.result, callbackOutcome(callback.result)]));
  });
  return [name, { ...operation, checkArguments([source, callback], check) {
    return [check(source), check(callback, functionType(parameters, "null"))];
  } }];
}

const retry = typedIntrinsic("async.retry", 2, ([callback, count], [source, attempts], fail) => {
  requireType(count, "number", attempts, "Async retry attempt counts", fail);
  if (!isFunctionType(callback) || callback.parameters.length !== 0) {
    fail(source, "async.retry requires a callback with no parameters");
  }
  return task(callbackOutcome(callback.result));
});

export const asyncCompositionBuiltins = new Map([
  ["resolved", typedIntrinsic("async.resolved", 1, ([type]) => task(type))],
  ["rejected", typedIntrinsic("async.rejected", 1, ([type], [arg], fail) => {
    requireType(type, "string", arg, "Async rejection messages", fail);
    return task("null");
  })],
  ["isAsync", { intrinsic: "async.isAsync", parameterTypes: ["any"], returnType: "boolean" }],
  ["sleep", { intrinsic: "async.sleep", parameterTypes: ["number"], returnType: task("null") }],
  ["delay", typedIntrinsic("async.delay", 2, ([type, duration], [, arg], fail) => {
    requireType(duration, "number", arg, "Async delay durations", fail);
    return task(type);
  })],
  compose("catchError", true),
  compose("finallyDo", false),
  ["retry", { ...retry, checkArguments([callback, attempts], check) {
    return [check(callback, functionType([], "null")), check(attempts, "number")];
  } }],
]);
