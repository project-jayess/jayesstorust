import { emitAsyncTask } from "./emit-async-task.js";
import { emitTimerDeadline } from "./emit-timer-deadline.js";

export const timerTaskOperations = new Set(["async.delay", "async.sleep", "timers.sleep"]);

export function emitTimerTask(operation, args) {
  const delayed = operation === "async.delay";
  const setup = delayed ? `let delayed_value = ${args[0]}; ` : "";
  const millis = delayed ? args[1] : args[0];
  const body = delayed ? "delayed_value" : "()";
  const readiness = "crate::JayessTaskReadiness::At { when: deadline, dispatch: Some(crate::jayess_timer_sleep_until) }";
  return `{
    ${setup}${emitTimerDeadline(operation, millis)}
    ${emitAsyncTask(body, readiness)}
  }`;
}
