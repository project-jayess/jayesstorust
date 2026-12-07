import { emitThrow } from "./emit-exceptions.js";
import { isFunctionType } from "../semantic/value-types.js";
import { emitHttpProducer } from "./emit-http-producer.js";
import { emitSubprocessReader } from "./emit-subprocess-reader.js";

export function emitHttpStreamBody(chunk, name, type) {
  const bytes = type === "bytes" ? "body.borrow().clone()" : "body.as_bytes().to_vec()";
  const source = type === "fileReadStream"
    ? `body.borrow_mut().take().unwrap_or_else(|| {
        ${emitThrow(`"http.${name}: file stream is closed"`)}
      })`
    : type === "subprocessStream" ? emitSubprocessReader("body")
    : isFunctionType(type) ? emitHttpProducer(name, type.result.result.inner)
    : `std::io::Cursor::new(${bytes})`;
  return `let chunk: f64 = ${chunk ?? "8192.0_f64"};
    if chunk.fract() != 0.0 || chunk < 1.0 || chunk >= usize::MAX as f64 {
      ${emitThrow(`"http.${name}: expected a positive whole chunk size in range"`)}
    }
    let source = Box::new(${source});`;
}
