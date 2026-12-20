import { emitBytesValue } from "./emit-byte-ranges.js";
import { emitThrow } from "./emit-exceptions.js";
import { emitReadChunkSize } from "./emit-stream-size.js";
import { cancellableSubprocessRead, subprocessRead } from "./emit-subprocess-reader.js";

export function emitReadSubprocessStream(stream, size, { token, operation = "stream.readChunkSync" } = {}) {
  return `{
    ${token ? cancellableSubprocessRead : subprocessRead}
    let stream = ${stream};
    ${emitReadChunkSize(size, operation)}
    let chunk = read_subprocess(&stream.0, size as usize, |bytes| bytes.to_vec()${token ? `, || ${token}.get().is_some()` : ""}).unwrap_or_else(|error| {
      ${emitThrow(`format!("${operation}: {}", error)`)}
    });
    ${token ? `let Some(chunk) = chunk else { ${emitThrow(`${token}.get().unwrap()`)} };` : ""}
    ${emitBytesValue("chunk")}
  }`;
}
