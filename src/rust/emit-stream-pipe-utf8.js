import { emitThrow } from "./emit-exceptions.js";
import { emitStreamWrite } from "./emit-stream-write.js";

export function emitUtf8Pipe(operation, writer) {
  const invalid = emitThrow(`"${operation}: invalid UTF-8"`);
  return {
    setup: "let mut pending = Vec::new();",
    write: `pending.try_reserve(length).unwrap_or_else(|_| {
        ${emitThrow(`"${operation}: unable to buffer UTF-8 chunk"`)}
      });
      pending.extend_from_slice(&chunk.borrow());
      let (valid, malformed) = match std::str::from_utf8(&pending) {
        Ok(text) => (text.len(), false),
        Err(error) => (error.valid_up_to(), error.error_len().is_some()),
      };
      if valid != 0 {
        ${emitStreamWrite(operation, `${writer}.clone()`, "&pending[..valid]")};
      }
      if malformed { ${invalid} }
      // Retain only an incomplete UTF-8 sequence for the next read.
      pending.drain(..valid);`,
    finish: `if !pending.is_empty() { ${invalid} }`,
  };
}
