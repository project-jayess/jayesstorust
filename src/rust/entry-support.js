import { monotonicClock } from "./emit-time.js";
import { configuredExitStatus, exitStatusStorage } from "./emit-exit-status.js";
import { jsonValidationRuntime } from "./emit-json-validation.js";
import { jsonValueWriter } from "./json-value-writer.js";
import { validationRuntime } from "./validation-runtime.js";
import { validationSchema } from "./validation-schema.js";
import { timerRuntime } from "./timer-runtime.js";
import { timerTokenRuntime } from "./timer-token.js";
import { windowTimerSupport } from "./window-timer-support.js";
import { netListenerScheduler } from "./net-listener-scheduler.js";
import { collectionSupport } from "./emit-collection-equality.js";
import { timerTaskOperations } from "./emit-timer-task.js";
import { cancellationTaskOperations } from "./emit-cancellation-task.js";
import { cancellationRuntime } from "./cancellation-runtime.js";
import { cancellationWaitRuntime } from "./cancellation-wait.js";
import { usesWorkerWait, workerWaitRuntime } from "./worker-wait.js";
import { workerReadinessRuntime } from "./worker-readiness.js";
import { asyncRaceRuntime, asyncSelectionRuntime } from "./async-selection-runtime.js";
import { asyncAnyRuntime } from "./async-any-runtime.js";
import { asyncTaskControls } from "../stdlib/async-task-control.js";
import { asyncTaskControlRuntime } from "./async-task-control-runtime.js";
import { taskReadinessRuntime } from "./task-readiness.js";
import { scheduledReceiveRuntime } from "./scheduled-receive.js";

export function entrySupport(modules, targets) {
  const specifiers = new Set(modules.flatMap(({ imports, exports }) =>
    [...imports, ...exports].map(({ specifier }) => specifier)));
  const items = [];
  if (specifiers.has("jayess:time")) items.push(monotonicClock);
  const used = [...targets];
  const waitsForCancellation = used.some(({ intrinsic }) => cancellationTaskOperations.has(intrinsic));
  const controlsTask = used.some(({ intrinsic }) => asyncTaskControls.has(intrinsic));
  const racesTasks = used.some(({ intrinsic }) => intrinsic === "async.race");
  const seeksSuccess = used.some(({ intrinsic }) => intrinsic === "async.any");
  const waitsForWorker = used.some(({ intrinsic }) => usesWorkerWait(intrinsic));
  const selectsTasks = controlsTask || racesTasks || seeksSuccess || waitsForWorker;
  const timerQueue = selectsTasks || waitsForCancellation || specifiers.has("jayess:timers") || specifiers.has("jayess:net")
    || used.some(({ intrinsic }) => timerTaskOperations.has(intrinsic) || intrinsic === "http.dispatch");
  const collections = specifiers.has("jayess:collections/map") || specifiers.has("jayess:collections/set");
  if (timerQueue || collections) items.push(timerTokenRuntime);
  if (timerQueue) items.push(timerRuntime);
  if (selectsTasks) items.push(workerReadinessRuntime, taskReadinessRuntime, scheduledReceiveRuntime);
  if (waitsForWorker) items.push(workerWaitRuntime);
  if (racesTasks || seeksSuccess) items.push(asyncSelectionRuntime);
  if (racesTasks) items.push(asyncRaceRuntime);
  if (seeksSuccess) items.push(asyncAnyRuntime);
  if (controlsTask) items.push(asyncTaskControlRuntime);
  const usesCancellation = used.some(({ intrinsic }) => intrinsic?.startsWith("cancellation.") ||
    intrinsic === "stream.pipeWithCancellationSync" || intrinsic === "deferred.stream.pipeWithCancellationSync");
  const hasCancellation = collections || waitsForCancellation || usesCancellation || controlsTask;
  if (hasCancellation) items.push(cancellationRuntime);
  if (waitsForCancellation) items.push(cancellationWaitRuntime);
  if (specifiers.has("jayess:net")) items.push(netListenerScheduler);
  if (specifiers.has("jayess:window")) items.push(windowTimerSupport(timerQueue));
  const validation = specifiers.has("jayess:validate");
  const usesJson = used.some(({ requiresJsonRuntime }) => requiresJsonRuntime);
  if (usesJson || collections || validation || ["jayess:json", "jayess:http", "jayess:toml", "jayess:config", "jayess:yaml", "jayess:xml", "jayess:kv"]
    .some((name) => specifiers.has(name))) {
    items.push(jsonValidationRuntime, jsonValueWriter);
  }
  if (collections || validation) items.push(validationSchema);
  if (collections) items.push(collectionSupport());
  if (validation) items.push(validationRuntime);
  const hasSystem = specifiers.has("jayess:system");
  if (hasSystem) items.push(exitStatusStorage);
  return { items, selectsTasks, hasCancellation, exitStatus: hasSystem ? configuredExitStatus : "status" };
}
