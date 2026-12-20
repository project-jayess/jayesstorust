import { join } from "jayess:array";
import { timeRuntime } from "../rust/time-runtime.js";

export function runtimeTime() {
  return join([timeRuntime, `
pub fn time_millis(_: Vec<V>) -> V { V::Number(_jayess_monotonic_millis()) }

fn time_checked(value: &V, operation: &str, convert: impl FnOnce(f64) -> f64) -> V {
    V::Number(_jayess_checked_duration(number(value), operation, convert).unwrap_or_else(|error| fault(&error)))
}

pub fn time_elapsed(args: Vec<V>) -> V {
    time_checked(&args[0], "time.elapsed", |start| _jayess_monotonic_millis() - start)
}

pub fn time_seconds(args: Vec<V>) -> V { time_checked(&args[0], "time.seconds", |seconds| seconds * 1_000.0) }
pub fn time_minutes(args: Vec<V>) -> V { time_checked(&args[0], "time.minutes", |minutes| minutes * 60_000.0) }

pub fn time_formatDuration(args: Vec<V>) -> V {
    V::text(_jayess_format_duration(number(&args[0])).unwrap_or_else(|error| fault(error)))
}
`], "");
}
