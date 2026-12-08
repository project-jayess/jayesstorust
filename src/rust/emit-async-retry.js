import { emitAsyncTask } from "./emit-async-task.js";
import { emitThrow } from "./emit-exceptions.js";
import { exceptionMessage } from "./exception-payload.js";

export function emitAsyncRetry([callback, count], invoke, typed) {
  const invalid = emitThrow('"async.retry: expected a positive safe integer attempt count"');
  const message = `${exceptionMessage("payload")}.is_some()`;
  const rejected = typed ? `(${message} || payload.is::<crate::JayessTypedThrow>())` : message;
  const body = `{
    let mut remaining = attempts as u64;
    loop {
      remaining -= 1;
      match std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| ${invoke})) {
        Ok(value) => break value,
        Err(payload) if remaining > 0 && ${rejected} => {},
        Err(payload) => std::panic::resume_unwind(payload),
      }
    }
  }`;
  return `{
    let callback = ${callback};
    let attempts: f64 = ${count};
    if !(1.0..=${Number.MAX_SAFE_INTEGER}.0_f64).contains(&attempts) || attempts.fract() != 0.0 {
      ${invalid}
    }
    ${emitAsyncTask(body)}
  }`;
}
