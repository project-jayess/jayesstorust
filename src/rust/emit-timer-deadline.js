import { emitThrow } from "./emit-exceptions.js";

export function emitTimerDeadline(operation, value) {
  const invalid = emitThrow(JSON.stringify(`${operation}: expected a finite nonnegative duration`));
  const overflow = emitThrow(JSON.stringify(`${operation}: duration out of range`));
  return `let millis: f64 = ${value};
    if millis < 0.0 { ${invalid} }
    let Ok(duration) = std::time::Duration::try_from_secs_f64(millis / 1000.0) else {
      ${invalid}
    };
    let Some(deadline) = std::time::Instant::now().checked_add(duration) else {
      ${overflow}
    };`;
}
