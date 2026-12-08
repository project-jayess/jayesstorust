import { typedIntrinsic } from "./typed-intrinsic.js";

export const asyncTaskControls = new Map([
  ["async.timeout", ["number"]],
  ["async.withTimeout", ["number"]],
  ["async.withCancellation", ["cancellationToken"]],
  ["async.timeoutWithCancellation", ["number", "cancellationToken"]],
]);

export const asyncTaskControlBuiltins = [...asyncTaskControls].map(([operation, controls]) => {
  const parameterTypes = ["any", ...controls];
  return [operation.slice("async.".length), {
    ...typedIntrinsic(operation, parameterTypes.length, ([task], [input], fail) => {
      if (task?.kind !== "asyncTask") fail(input, `${operation} requires an async task`);
      return task;
    }),
    parameterTypes,
  }];
});
