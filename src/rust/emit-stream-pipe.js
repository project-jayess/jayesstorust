import { emitThrow } from "./emit-exceptions.js";
import { emitFileStream } from "./emit-file-stream.js";
import { emitReadSubprocessStream } from "./emit-subprocess-stream.js";
import { emitReadChunkSize } from "./emit-stream-size.js";
import { emitUtf8Pipe } from "./emit-stream-pipe-utf8.js";
import { emitStreamWrite } from "./emit-stream-write.js";

function pipeOutput(operation, writers) {
  if (operation === "stream.pipeTextSync") return emitUtf8Pipe(operation, writers[0]);
  const writeOperation = operation === "stream.pipeSync" ? "stream.writeChunkSync" : operation;
  const writes = writers.map((writer) =>
    `${emitStreamWrite(writeOperation, `${writer}.clone()`, "chunk.borrow().as_slice()")};`);
  return { write: writes.join("\n      ") };
}

export function emitStreamPipe(operation, [reader, ...outputs], sourceType) {
  const token = operation === "stream.pipeWithCancellationSync" ? outputs.pop() : undefined;
  const size = outputs.pop();
  const writers = outputs.map((_, index) => `writer_${index}`);
  const file = sourceType === "fileReadStream";
  const closed = (end) => emitThrow(`"${operation}: ${end} stream is closed"`);
  const read = file
    ? emitFileStream("stream.readChunkSync", ["reader.clone()", "limit"], true)
    : emitReadSubprocessStream("reader.clone()", "size", token === undefined ? undefined : { token: "token", operation });
  const transfer = pipeOutput(operation, writers);
  const open = writers.map((writer) => `if ${writer}.borrow().is_none() { ${closed("destination")} }`);
  const check = token === undefined ? "" : `if let Some(reason) = token.get() { ${emitThrow("reason")} }`;
  return `{
    let reader = ${reader};
    ${writers.map((writer, index) => `let ${writer} = ${outputs[index]};`).join("\n    ")}
    let chunk_size = ${size};
    ${token === undefined ? "" : `let token = ${token};`}
    ${emitReadChunkSize("chunk_size", operation)}
    ${check}
    ${open.join("\n    ")}
    ${file ? `let mut remaining = {
      use std::io::Seek as _;
      let mut reader = reader.borrow_mut();
      let Some(file) = reader.as_mut() else { ${closed("source")} };
      (|| -> std::io::Result<_> {
        let metadata = file.metadata()?;
        if metadata.is_file() {
          Ok(Some(metadata.len().saturating_sub(file.stream_position()?)))
        } else {
          Ok(None)
        }
      })().unwrap_or_else(|error| { ${emitThrow(`format!("${operation}: {}", error)`)} })
    };` : ""}
    ${transfer.setup ?? ""}
    loop {
      ${check}
      ${file ? "if remaining == Some(0) { break; } let limit = remaining.map_or(size as u64, |left| (size as u64).min(left));" : ""}
      let chunk = ${read};
      let length = chunk.borrow().len();
      if length == 0 { break; }
      ${transfer.write}
      ${file ? "remaining = remaining.map(|left| left - length as u64);" : ""}
    }
    ${check}
    ${transfer.finish ?? ""}
  }`;
}
