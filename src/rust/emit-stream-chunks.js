import { emitAsyncTask } from "./emit-async-task.js";
import { emitBytesValue } from "./emit-byte-ranges.js";
import { emitThrow } from "./emit-exceptions.js";
import { emitFileStream } from "./emit-file-stream.js";
import { emitIteratorHandle } from "./emit-iterator-handle.js";
import { emitReadChunkSize } from "./emit-stream-size.js";
import { emitReadSubprocessStream } from "./emit-subprocess-stream.js";

const slots = "(0..max_chunks as usize)";

export function emitStreamChunks(operation, [reader, size, count], sourceType) {
  const read = sourceType === "subprocessStream"
    ? emitReadSubprocessStream("reader.clone()", "size")
    : emitFileStream("stream.readChunkSync", ["reader.clone()", "size as u64"], true);
  const invalidCount = emitThrow(`"${operation}: expected a nonnegative whole chunk count in range"`);
  const chunks = operation === "stream.chunks" ? taskChunks(read)
    : emitIteratorHandle(`${slots}.map(move |_| ${read}).take_while(|chunk| !chunk.borrow().is_empty())`);
  return `{
    let reader = ${reader};
    let chunk_size = ${size};
    let max_chunks = ${count};
    ${emitReadChunkSize("chunk_size", operation)}
    if !(0.0..=${Number.MAX_SAFE_INTEGER}.0).contains(&max_chunks) ||
       max_chunks >= usize::MAX as f64 || max_chunks.fract() != 0.0 {
      ${invalidCount}
    }
    ${chunks}
  }`;
}

function taskChunks(read) {
  const task = emitAsyncTask(`{
    if exhausted.get() { ${emitBytesValue("Vec::<u8>::new()")} } else {
      let chunk = ${read};
      if chunk.borrow().is_empty() { exhausted.set(true); }
      chunk
    }
  }`);
  const iterator = `${slots}.map_while(move |_| {
    if exhausted.get() { return None; }
    let exhausted = exhausted.clone();
    let reader = reader.clone();
    Some(${task})
  }).fuse()`;
  return `let exhausted = std::rc::Rc::new(std::cell::Cell::new(false));
    ${emitIteratorHandle(iterator)}`;
}
