import { emitBytesValue } from "./emit-byte-ranges.js";
import { emitThrow } from "./emit-exceptions.js";
import { compressionRuntime } from "./compression-runtime.js";

export function emitCompress(operation, [input]) {
  const encode = operation === "compress.deflate" || operation === "compress.gzip";
  const gzip = operation === "compress.gzip" || operation === "compress.gunzip";
  const output = encode ? `compress_deflate_data(&input, ${gzip})`
    : `compress_inflate_data(&input, ${gzip}).unwrap_or_else(|error| {
      ${emitThrow(`format!("${operation}: {}", error)`)}
    })`;
  return `{
    ${compressionRuntime}
    let input = ${input};
    let input = input.borrow();
    let output = ${output};
    ${emitBytesValue("output")}
  }`;
}
