import { emitThrow } from "./emit-exceptions.js";

export function emitByteLimit(maximum, operation) {
  return `let limit = ${maximum};
    if !(0.0..=9_007_199_254_740_991.0).contains(&limit) || limit >= usize::MAX as f64 || limit.fract() != 0.0 {
      ${emitThrow(`"${operation}: expected a nonnegative whole byte limit in range"`)}
    }
    let limit = limit as usize;`;
}
