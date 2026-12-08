import { emitCaughtTypedThrow, emitTypedThrow } from "./emit-typed-throw.js";
import { threadValue } from "./emit-thread-values.js";

export function emitWorkerOutcome(body, result, rejection) {
  // Decode the payload on its originating thread before producing the transferable value.
  const failure = emitCaughtTypedThrow(rejection, rejection, "std::panic::resume_unwind(payload)");
  return `match std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| ${body})) {
    Ok(value) => Ok(${threadValue("value", result, true)}),
    Err(payload) => Err(${threadValue(failure, rejection, true)}),
  }`;
}

export function emitJoinedWorkerOutcome(result, rejection) {
  return `match value {
    Ok(value) => ${threadValue("value", result, false)},
    Err(reason) => ${emitTypedThrow(threadValue("reason", rejection, false), rejection)},
  }`;
}
