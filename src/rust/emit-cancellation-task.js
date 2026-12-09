import { emitDeferredLocalTask, emitLocalTask } from "./emit-async-task.js";
import { emitThrow } from "./emit-exceptions.js";
import { emitTimerDeadline } from "./emit-timer-deadline.js";

export const cancellationTaskOperations = new Set(["async.whenCancelled", "async.sleepWithCancellation"]);

export function emitCancellationTask(operation, args) {
  if (operation === "async.whenCancelled") {
    return emitDeferredLocalTask(args, ([token]) => `crate::jayess_wait_for_cancellation(${token}, None).await.unwrap()`);
  }
  const [millis, token] = args;
  const body = `{
    if let Some(reason) = crate::jayess_wait_for_cancellation(token, Some(deadline)).await {
      ${emitThrow("reason")}
    }
  }`;
  return `{ let duration_value = ${millis}; let token = ${token};
    ${emitTimerDeadline(operation, "duration_value")}
    ${emitLocalTask(body)} }`;
}
