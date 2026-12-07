import { emitThrow } from "./emit-exceptions.js";
import { emitFileStream } from "./emit-file-stream.js";
import { emitReadSubprocessStream } from "./emit-subprocess-stream.js";
import { emitReadChunkSize } from "./emit-stream-size.js";

export function emitStreamPipe([reader, writer, size], sourceType) {
  const file = sourceType === "fileReadStream";
  const closed = (end) => emitThrow(`"stream.pipeSync: ${end} stream is closed"`);
  const read = file
    ? emitFileStream("stream.readChunkSync", ["reader.clone()", "limit"], true)
    : emitReadSubprocessStream("reader.clone()", "size");
  return `{
    let reader = ${reader};
    let writer = ${writer};
    ${emitReadChunkSize(size, "stream.pipeSync")}
    if writer.borrow().is_none() { ${closed("destination")} }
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
      })().unwrap_or_else(|error| { ${emitThrow('format!("stream.pipeSync: {}", error)')} })
    };` : ""}
    loop {
      ${file ? "if remaining == Some(0) { break; } let limit = remaining.map_or(size as u64, |left| (size as u64).min(left));" : ""}
      let chunk = ${read};
      let length = chunk.borrow().len();
      if length == 0 { break; }
      ${emitFileStream("stream.writeChunkSync", ["writer.clone()", "chunk"])};
      ${file ? "remaining = remaining.map(|left| left - length as u64);" : ""}
    }
  }`;
}
