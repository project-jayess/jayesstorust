import { emitBytesValue } from "./emit-byte-ranges.js";
import { emitThrow } from "./emit-exceptions.js";
import { emitSubprocessReader } from "./emit-subprocess-reader.js";
import { emitByteLimit } from "./emit-byte-limit.js";
import { streamCollectionRuntime } from "./stream-collection-runtime.js";

function collectionValue(result, complete) {
  if (result === "bytes") return emitBytesValue("bytes");
  const text = complete("decode_stream_text(bytes)");
  if (result === "string") return `std::rc::Rc::<str>::from(${text})`;
  return `std::rc::Rc::new((${text}).lines().map(std::rc::Rc::<str>::from).collect::<Vec<_>>())`;
}

export function emitStreamCollection(operation, [stream, maximum], sourceType, { result, limit }) {
  const fail = (message) => emitThrow(`"${operation}: ${message}"`);
  const complete = (code) => `${code}.unwrap_or_else(|error| { ${emitThrow(`format!("${operation}: {}", error)`)} })`;
  const checkLimit = limit ? emitByteLimit(maximum, operation) : "";
  const reader = sourceType === "subprocessStream"
    ? `let reader = ${emitSubprocessReader("stream")};`
    : `let mut slot = stream.borrow_mut();
    let Some(reader) = slot.as_mut() else { ${fail("stream is closed")} };`;
  const bound = limit === "complete" ? "Complete(limit)" : limit === "prefix" ? "Prefix(limit)" : "All";
  return `{
    ${streamCollectionRuntime}
    let stream = ${stream};
    ${checkLimit}
    ${reader}
    let bytes = ${complete(`read_stream_data(reader, StreamReadLimit::${bound})`)};
    ${collectionValue(result, complete)}
  }`;
}
