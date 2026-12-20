import { emitThrow } from "./emit-exceptions.js";
import { emitStreamWrite } from "./emit-stream-write.js";
import { utf8PipeRuntime } from "./utf8-pipe-runtime.js";

export function emitUtf8Pipe(operation, writer) {
  const invalid = emitThrow(`"${operation}: invalid UTF-8"`);
  return {
    setup: `${utf8PipeRuntime} let mut pending = Vec::new();`,
    write: `write_utf8_chunk(&mut pending, &chunk.borrow(), |bytes| {
        ${emitStreamWrite(operation, `${writer}.clone()`, "bytes")};
        Ok(())
      }).unwrap_or_else(|error| { ${emitThrow(`format!("${operation}: {}", error)`)} });`,
    finish: `if !pending.is_empty() { ${invalid} }`,
  };
}
