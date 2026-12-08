import { emitBytesValue } from "./emit-byte-ranges.js";
import { emitThrow } from "./emit-exceptions.js";
import { emitSubprocessReader } from "./emit-subprocess-reader.js";
import { emitByteLimit } from "./emit-byte-limit.js";

function collectionValue(result, fail) {
  if (result === "bytes") return emitBytesValue("bytes");
  const text = `String::from_utf8(bytes).unwrap_or_else(|_| { ${fail("invalid UTF-8")} })`;
  if (result === "string") return `std::rc::Rc::<str>::from(${text})`;
  return `std::rc::Rc::new((${text}).lines().map(std::rc::Rc::<str>::from).collect::<Vec<_>>())`;
}

export function emitStreamCollection(operation, [stream, maximum], sourceType, { result, limit }) {
  const fail = (message) => emitThrow(`"${operation}: ${message}"`);
  const checkLimit = limit ? emitByteLimit(maximum, operation) : "";
  const reader = sourceType === "subprocessStream"
    ? `let ${limit ? "" : "mut "}reader = ${emitSubprocessReader("stream")};`
    : `let mut slot = stream.borrow_mut();
    let Some(reader) = slot.as_mut() else { ${fail("stream is closed")} };`;
  // Complete reads probe one extra byte. Prefix reads leave the following byte unread.
  const complete = limit === "complete";
  const source = limit ? `reader.take(limit as u64${complete ? " + 1" : ""})` : "reader";
  const check = complete ? `if bytes.len() > limit { ${fail("byte limit exceeded")} }` : "";
  return `{
    use std::io::Read as _;
    let stream = ${stream};
    ${checkLimit}
    ${reader}
    let mut bytes = Vec::new();
    ${source}.read_to_end(&mut bytes).unwrap_or_else(|error| {
      ${emitThrow(`format!("${operation}: {}", error)`)}
    });
    ${check}
    ${collectionValue(result, fail)}
  }`;
}
