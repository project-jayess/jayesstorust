import { emitThrow } from "./emit-exceptions.js";
import { chunkSizeRuntime } from "./stream-limits-runtime.js";

export function emitReadChunkSize(size, operation = "stream.readChunkSync") {
  return `${chunkSizeRuntime} let size = ${size};
    if checked_chunk_size(size).is_none() { ${emitThrow(`"${operation}: expected a positive whole chunk size"`)} }`;
}
