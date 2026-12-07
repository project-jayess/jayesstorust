import { emitAsyncTask, emitDeferredTask } from "./emit-async-task.js";
import { emitThrow } from "./emit-exceptions.js";
import { emitTimerDeadline } from "./emit-timer-deadline.js";

export const cancellationTaskOperations = new Set(["async.whenCancelled", "async.sleepWithCancellation"]);

export function emitCancellationTask(operation, args) {
  if (operation === "async.whenCancelled") {
    return emitDeferredTask(args, ([token]) =>
      `std::rc::Rc::<str>::from(crate::jayess_wait_for_cancellation(&${token}, None).unwrap())`);
  }
  const [millis, token] = args;
  const body = `{
    if let Some(reason) = crate::jayess_wait_for_cancellation(&token, Some(deadline)) {
      ${emitThrow("reason")}
    }
  }`;
  return `{ let duration_value = ${millis}; let token = ${token};
    ${emitTimerDeadline(operation, "duration_value")}
    ${emitAsyncTask(body)} }`;
}
