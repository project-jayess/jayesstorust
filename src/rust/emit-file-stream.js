import { emitBytesValue } from "./emit-byte-ranges.js";
import { emitThrow } from "./emit-exceptions.js";
import { emitReadChunkSize } from "./emit-stream-size.js";
import { emitStreamWrite } from "./emit-stream-write.js";

export function emitFileStream(operation, [handle, argument], preparedSize = false) {
  const complete = (call) => `(${call}).unwrap_or_else(|error| {
    ${emitThrow(`format!("${operation}: {}", error)`)}
  })`;
  const closed = emitThrow(`"${operation}: stream is closed"`);
  switch (operation) {
    case "stream.openReadSync":
    case "stream.openWriteSync": {
      const method = operation === "stream.openReadSync" ? "open" : "create";
      const file = complete(`std::fs::File::${method}(&*(${handle}))`);
      return `std::rc::Rc::new(std::cell::RefCell::new(Some(${file})))`;
    }
    case "stream.readChunkSync":
      return `{
        use std::io::Read as _;
        let stream = ${handle};
        ${preparedSize ? "" : emitReadChunkSize(argument)}
        let mut slot = stream.borrow_mut();
        let Some(file) = slot.as_mut() else { ${closed} };
        let mut bytes = Vec::new();
        ${complete(`file.take(${preparedSize ? argument : "size as u64"}).read_to_end(&mut bytes)`)};
        ${emitBytesValue("bytes")}
      }`;
    case "stream.writeChunkSync":
      return emitStreamWrite(operation, handle, "bytes.borrow().as_slice()", { prepare: `let bytes = ${argument};` });
    case "stream.writeTextSync":
    case "stream.writeLineSync":
      return emitStreamWrite(operation, handle, "text.as_bytes()", {
        prepare: `let text = ${argument};`, newline: operation === "stream.writeLineSync",
      });
    case "stream.closeSync":
      return `{
        let stream = ${handle};
        let closed = stream.borrow_mut().take();
        if closed.is_none() { ${closed} }
      }`;
    default:
      throw new TypeError(`Unsupported file stream operation: ${operation}`);
  }
}
