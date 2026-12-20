import { emitThrow } from "./emit-exceptions.js";
import { byteLimitRuntime } from "./stream-limits-runtime.js";

export function emitByteLimit(maximum, operation) {
  return `${byteLimitRuntime} let limit = checked_byte_limit(${maximum}).unwrap_or_else(|| {
      ${emitThrow(`"${operation}: expected a nonnegative whole byte limit in range"`)}
    });`;
}
