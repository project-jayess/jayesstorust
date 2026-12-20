import { timeRuntime } from "./time-runtime.js";
import { configuredExitStatus, exitStatusStorage } from "./emit-exit-status.js";
import { jsonValidationRuntime } from "./emit-json-validation.js";
import { jsonValueWriter } from "./json-value-writer.js";
import { validationRuntime } from "./validation-runtime.js";
import { validationSchema } from "./validation-schema.js";
import { timerRuntime } from "./timer-runtime.js";
import { timerDispatch } from "./timer-dispatch.js";
import { timerLocalDispatch } from "./timer-local-dispatch.js";
import { timerTokenRuntime } from "./timer-token.js";
import { timerLocalWait } from "./timer-local-wait.js";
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
import { asyncSelectionPoll } from "./async-selection-poll.js";
import { asyncAnyRuntime } from "./async-any-runtime.js";
import { asyncTaskControls } from "../stdlib/async-task-control.js";
import { asyncTaskControlRuntime } from "./async-task-control-runtime.js";
import { taskReadinessRuntime } from "./task-readiness.js";
import { scheduledReceiveRuntime } from "./scheduled-receive.js";
import { localJoinRuntime } from "./local-join.js";
import { concurrentBatchOperation } from "./emit-concurrent-batch.js";
import { httpDispatchTransport } from "./http-dispatch-transport.js";
import { httpBodyRuntime } from "./http-body-runtime.js";
import { httpClientTransport } from "./http-client-transport.js";
import { httpRouteRuntime } from "./http-route-runtime.js";
import { httpSignedCookieRuntime } from "./http-signed-cookie-runtime.js";
import { colorRuntime } from "./color-runtime.js";
import { layoutRuntime } from "./layout-runtime.js";
import { httpStreamSource } from "./http-stream-source.js";
import { httpStreamWriter } from "./http-stream-writer.js";
import { httpStreamPull } from "./http-stream-pull.js";
import { expressRuntime } from "./express-runtime.js";
import { expressWire } from "./express-wire.js";
import { httpStreamControl } from "./http-pull-reader.js";
import { expressMultipart } from "./express-multipart.js";

export function entrySupport(modules, targets, runtime) {
  const specifiers = new Set(modules.flatMap(({ imports, exports }) =>
    [...imports, ...exports].map(({ specifier }) => specifier)));
  const items = [];
  if (specifiers.has("jayess:time")) items.push(timeRuntime);
  const used = [...targets];
  const express = used.some(({ intrinsic }) => intrinsic?.startsWith("express.") && intrinsic !== "express.bodyJson");
  const waitsForCancellation = used.some(({ intrinsic }) => cancellationTaskOperations.has(intrinsic));
  const controlsTask = used.some(({ intrinsic }) => asyncTaskControls.has(intrinsic));
  const racesTasks = used.some(({ intrinsic }) => intrinsic === "async.race");
  const seeksSuccess = used.some(({ intrinsic }) => intrinsic === "async.any");
  const waitsForWorker = express || used.some(({ intrinsic }) => usesWorkerWait(intrinsic));
  const selectsTasks = controlsTask || racesTasks || seeksSuccess || waitsForWorker;
  const timerQueue = selectsTasks || waitsForCancellation || specifiers.has("jayess:timers") || specifiers.has("jayess:net")
    || used.some(({ intrinsic }) => timerTaskOperations.has(intrinsic));
  const collections = specifiers.has("jayess:collections/map") || specifiers.has("jayess:collections/set");
  if (timerQueue || collections) items.push(timerTokenRuntime);
  if (timerQueue) items.push(timerRuntime, timerDispatch, timerLocalDispatch);
  if (used.some(({ intrinsic }) => intrinsic === "timers.setTimeout" || intrinsic === "timers.setInterval")) {
    items.push(timerLocalWait);
  }
  if (selectsTasks) items.push(workerReadinessRuntime, taskReadinessRuntime, scheduledReceiveRuntime(timerQueue));
  if (waitsForWorker) items.push(workerWaitRuntime);
  if (specifiers.has("jayess:http") || express) items.push(httpStreamSource);
  if (used.some(({ intrinsic }) => intrinsic?.startsWith("http.request"))) items.push(httpClientTransport);
  if (express || used.some(({ intrinsic }) => intrinsic?.startsWith("http.routing."))) items.push(httpRouteRuntime);
  if (express) items.push(expressWire, expressRuntime);
  if (used.some(({ intrinsic }) => intrinsic === "express.multipart")) items.push(expressMultipart);
  if (used.some(({ intrinsic }) => intrinsic?.startsWith("color."))) items.push(colorRuntime);
  if (used.some(({ intrinsic }) => intrinsic?.startsWith("layout."))) items.push(layoutRuntime);
  if (used.some(({ intrinsic }) => intrinsic?.startsWith("http.signedCookie."))) {
    items.push(`mod jayess_signed_cookie { ${httpSignedCookieRuntime} }`);
  }
  const httpDispatch = used.some(({ intrinsic }) => intrinsic === "http.dispatch");
  if (express || httpDispatch) items.push(httpStreamControl);
  if (httpDispatch) {
    items.push(httpBodyRuntime, httpDispatchTransport, httpStreamWriter, httpStreamPull);
  }
  if (racesTasks || seeksSuccess) items.push(asyncSelectionRuntime, asyncSelectionPoll);
  if (express || used.some(({ intrinsic }) => intrinsic === concurrentBatchOperation)) items.push(localJoinRuntime);
  if (racesTasks) items.push(asyncRaceRuntime);
  if (seeksSuccess) items.push(asyncAnyRuntime);
  if (controlsTask) items.push(asyncTaskControlRuntime);
  const usesCancellation = used.some(({ intrinsic }) => intrinsic?.startsWith("cancellation.") ||
    intrinsic === "stream.pipeWithCancellationSync" || intrinsic === "deferred.stream.pipeWithCancellationSync" ||
    /^http\.request.*Cancellation$/u.test(intrinsic ?? ""));
  const hasCancellation = collections || waitsForCancellation || usesCancellation || controlsTask;
  if (hasCancellation) items.push(cancellationRuntime);
  if (waitsForCancellation) items.push(cancellationWaitRuntime);
  if (specifiers.has("jayess:net")) items.push(netListenerScheduler);
  if (runtime?.has("jayess_window")) items.push(windowTimerSupport(timerQueue));
  const validation = specifiers.has("jayess:validate");
  const usesJson = used.some(({ requiresJsonRuntime }) => requiresJsonRuntime);
  if (usesJson || collections || validation || ["jayess:json", "jayess:http", "jayess:express", "jayess:toml", "jayess:config", "jayess:yaml", "jayess:xml", "jayess:kv"]
    .some((name) => specifiers.has(name))) {
    items.push(jsonValidationRuntime, jsonValueWriter);
  }
  if (collections || validation) items.push(validationSchema);
  if (collections) items.push(collectionSupport());
  if (validation) items.push(validationRuntime);
  const hasSystem = specifiers.has("jayess:system");
  if (hasSystem) items.push(exitStatusStorage);
  return { items, selectsTasks, timerQueue, hasCancellation, localTasks: express,
    exitStatus: hasSystem ? configuredExitStatus : "status" };
}
