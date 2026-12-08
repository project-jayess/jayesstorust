import { requireType } from "../semantic/check-expression.js";
import { canPassCallableArgument } from "../semantic/callable-argument.js";
import { functionType, isFunctionType, joinTypes, valueAlternatives } from "../semantic/value-types.js";
import { typedIntrinsic } from "./typed-intrinsic.js";
import { nonStringRejection, rejectionReason, taskRejection } from "../semantic/task-rejections.js";
import { taskWithStoredValues } from "../semantic/task-storage.js";
import { joinThrows } from "../semantic/local-exceptions.js";

const callbackOutcome = (type) => joinTypes(valueAlternatives(type).map((value) =>
  value?.kind === "asyncTask" ? value.result : value));
const callbackRejection = (callback) => joinThrows(callback.throws, taskRejection([callback.result]));
const taskOperation = (name, arity, result) =>
  ({ ...typedIntrinsic(name, arity, result), acceptsThrowingCallbacks: true });

function compose(name, recovery) {
  const parameters = (source) => recovery ? [rejectionReason(source?.rejection)] : [];
  const operation = taskOperation(`async.${name}`, 2, ([source, callback], args, fail) => {
    if (source?.kind !== "asyncTask") fail(args[0], `async.${name} requires an async task`);
    const inputs = parameters(source);
    if (!isFunctionType(callback) || callback.parameters.length !== inputs.length ||
        !inputs.every((type, index) => canPassCallableArgument(type, callback.parameters[index]))) {
      const reason = source.rejection === undefined ? "a string" : "the task's rejection types";
      fail(args[1], `async.${name} requires ${recovery ? `a callback accepting ${reason}` : "a callback with no parameters"}`);
    }
    const rejection = callbackRejection(callback);
    const captures = [source, callback];
    if (!recovery) return taskWithStoredValues(source.result, joinThrows(source.rejection, rejection), captures);
    return taskWithStoredValues(joinTypes([source.result, callbackOutcome(callback.result)]), rejection, captures);
  });
  return [name, { ...operation, checkArguments([source, callback], check) {
    const type = check(source);
    return [type, check(callback, functionType(parameters(type), "null"))];
  } }];
}

const retry = taskOperation("async.retry", 2, ([callback, count], [source, attempts], fail) => {
  requireType(count, "number", attempts, "Async retry attempt counts", fail);
  if (!isFunctionType(callback) || callback.parameters.length !== 0) {
    fail(source, "async.retry requires a callback with no parameters");
  }
  return taskWithStoredValues(callbackOutcome(callback.result), callbackRejection(callback), [callback]);
});

export const asyncCompositionBuiltins = new Map([
  ["resolved", taskOperation("async.resolved", 1, ([type]) => taskWithStoredValues(type, undefined, [type]))],
  ["rejected", taskOperation("async.rejected", 1, ([type]) => taskWithStoredValues("null", nonStringRejection(type), [type]))],
  ["isAsync", { intrinsic: "async.isAsync", parameterTypes: ["any"], returnType: "boolean" }],
  ["sleep", { intrinsic: "async.sleep", parameterTypes: ["number"], returnType: taskWithStoredValues("null") }],
  ["delay", taskOperation("async.delay", 2, ([type, duration], [, arg], fail) => {
    requireType(duration, "number", arg, "Async delay durations", fail);
    return taskWithStoredValues(type, undefined, [type]);
  })],
  compose("catchError", true),
  compose("finallyDo", false),
  ["retry", { ...retry, checkArguments([callback, attempts], check) {
    return [check(callback, functionType([], "null")), check(attempts, "number")];
  } }],
]);
