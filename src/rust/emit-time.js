import { emitThrow } from "./emit-exceptions.js";

const millis = "crate::_jayess_monotonic_millis()";

export const monotonicClock = `fn _jayess_monotonic_millis() -> f64 {
    static ORIGIN: std::sync::OnceLock<std::time::Instant> = std::sync::OnceLock::new();
    ORIGIN.get_or_init(std::time::Instant::now).elapsed().as_secs_f64() * 1000.0
}`;

export function emitTime(operation, [arg]) {
  if (operation === "time.millis") return millis;
  const result = {
    "time.elapsed": `${millis} - value`,
    "time.seconds": "value * 1_000.0",
    "time.minutes": "value * 60_000.0",
  }[operation];
  const validation = `let value: f64 = ${arg};
    if !value.is_finite() { ${emitThrow(JSON.stringify(`${operation}: expected a finite number`))} }`;
  if (result) return `{ ${validation} let result = ${result};
    if !result.is_finite() { ${emitThrow(JSON.stringify(`${operation}: duration out of range`))} }
    result }`;
  return `{ ${validation}
    let rounds = value.abs().round();
    let mut text = String::new();
    if value < 0.0 && rounds != 0.0 { text.push('-'); }
    let minutes = (rounds / 60_000.0).floor();
    let seconds = (rounds % 60_000.0 / 1000.0).floor();
    let milliseconds = rounds % 1000.0;
    if minutes != 0.0 { text.push_str(&format!("{minutes}m")); }
    if seconds != 0.0 { text.push_str(&format!("{seconds}s")); }
    if milliseconds != 0.0 || rounds == 0.0 { text.push_str(&format!("{milliseconds}ms")); }
    std::rc::Rc::<str>::from(text)
  }`;
}

