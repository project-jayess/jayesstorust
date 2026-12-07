import { emitThrow } from "./emit-exceptions.js";

export function emitReadChunkSize(size, operation = "stream.readChunkSync") {
  return `let size = ${size};
    if !(size > 0.0 && size < usize::MAX as f64 && size.fract() == 0.0) {
      ${emitThrow(`"${operation}: expected a positive whole chunk size"`)}
    }`;
}
