import { emitThrow } from "./emit-exceptions.js";
import { borrowRustBytes, prepareRustByteBorrow } from "./emit-rust-byte-borrow.js";

export function prepareFixedByteArgument(type, length, value, setup, lifted) {
  const checked = (slice) => `<${type}>::try_from(${slice}).unwrap_or_else(|_| {
    ${emitThrow(`"Rust fixed byte array requires exactly ${length} bytes"`)}
  })`;
  if (type.startsWith("&")) return prepareRustByteBorrow(type, value, setup, lifted, checked);
  return lifted ? `${value}.as_ref().map(|bytes| ${checked(`${borrowRustBytes("bytes")}.as_slice()`)})`
    : checked(`${borrowRustBytes(value)}.as_slice()`);
}
