import { typedIntrinsic } from "./typed-intrinsic.js";
import { workerOperation } from "./worker-operation.js";
import { asyncCompositionBuiltins } from "./async-composition.js";
import { asyncBatchBuiltins } from "./async-batch.js";
import { asyncCancellationBuiltins } from "./async-cancellation.js";
import { asyncSelectionBuiltins } from "./async-selection.js";
import { asyncTaskControlBuiltins } from "./async-task-control.js";

export const asyncTaskBuiltins = new Map([
  ...asyncCompositionBuiltins,
  ...asyncBatchBuiltins,
  ...asyncCancellationBuiltins,
  ...asyncTaskControlBuiltins,
  ...asyncSelectionBuiltins,
  ["spawn", workerOperation("async.spawn", "asyncTask")],
  ["waitSync", typedIntrinsic("async.waitSync", 1, ([type], [node], fail) => {
    if (type?.kind !== "asyncTask") fail(node, "async.waitSync requires an async task");
    return type.result;
  })],
]);
