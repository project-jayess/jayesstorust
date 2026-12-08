import { emitThrow } from "./emit-exceptions.js";

export function emitSubprocessDuration(timeout) {
  if (timeout === undefined) return "None";
  return `{
    let millis = ${timeout};
    if !(millis >= 0.0 && millis < u64::MAX as f64 && millis.fract() == 0.0) {
      ${emitThrow('"subprocess: timeoutMillis must be a whole nonnegative duration"')}
    }
    Some(std::time::Duration::from_millis(millis as u64))
  }`;
}
