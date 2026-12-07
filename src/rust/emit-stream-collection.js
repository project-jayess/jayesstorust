import { emitBytesValue } from "./emit-byte-ranges.js";
import { emitThrow } from "./emit-exceptions.js";
import { emitSubprocessReader } from "./emit-subprocess-reader.js";

export function emitStreamCollection(operation, [stream, maximum], sourceType, { result, bounded }) {
  const fail = (message) => emitThrow(`"${operation}: ${message}"`);
  const limit = bounded ? `let limit = ${maximum};
    if !(0.0..=9_007_199_254_740_991.0).contains(&limit) || limit >= usize::MAX as f64 || limit.fract() != 0.0 {
      ${fail("expected a nonnegative whole byte limit in range")}
    }
    let limit = limit as usize;` : "";
  const reader = sourceType === "subprocessStream"
    ? `let ${bounded ? "" : "mut "}reader = ${emitSubprocessReader("stream")};`
    : `let mut slot = stream.borrow_mut();
    let Some(reader) = slot.as_mut() else { ${fail("stream is closed")} };`;
  // One extra byte distinguishes a stream at the limit from one over it.
  const source = bounded ? "reader.take(limit as u64 + 1)" : "reader";
  const check = bounded ? `if bytes.len() > limit { ${fail("byte limit exceeded")} }` : "";
  const value = result === "bytes" ? emitBytesValue("bytes")
    : `std::rc::Rc::<str>::from(String::from_utf8(bytes).unwrap_or_else(|_| {
      ${fail("invalid UTF-8")}
    }))`;
  return `{
    use std::io::Read as _;
    let stream = ${stream};
    ${limit}
    ${reader}
    let mut bytes = Vec::new();
    ${source}.read_to_end(&mut bytes).unwrap_or_else(|error| {
      ${emitThrow(`format!("${operation}: {}", error)`)}
    });
    ${check}
    ${value}
  }`;
}
