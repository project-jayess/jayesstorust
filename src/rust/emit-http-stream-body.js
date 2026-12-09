import { emitThrow } from "./emit-exceptions.js";
import { isFunctionType } from "../semantic/value-types.js";
import { emitHttpProducer } from "./emit-http-producer.js";
import { cancellableSubprocessRead, emitCopySubprocessBytes } from "./emit-subprocess-reader.js";

function emitSubprocessSource() {
  const cancelled = "|| stop.load(std::sync::atomic::Ordering::Relaxed)";
  return `{
    ${cancellableSubprocessRead}
    let cursor = body.0.clone();
    let keepalive = body.1.upgrade();
    crate::JayessHttpSource::Native(Box::new(move |buffer, stop| {
      let _keepalive = &keepalive;
      ${emitCopySubprocessBytes("&cursor", "buffer", cancelled)}.map(|count| count.unwrap_or(0))
    }))
  }`;
}

export function emitHttpStreamBody(chunk, name, type) {
  const bytes = type === "bytes" ? "body.borrow().clone()" : "body.as_bytes().to_vec()";
  const reader = type === "fileReadStream"
    ? `body.borrow_mut().take().unwrap_or_else(|| {
        ${emitThrow(`"http.${name}: file stream is closed"`)}
      })`
    : `std::io::Cursor::new(${bytes})`;
  const source = type === "subprocessStream" ? emitSubprocessSource()
    : isFunctionType(type) ? emitHttpProducer(name, type.result.result.inner)
    : `crate::JayessHttpSource::reader(${reader})`;
  return `let chunk: f64 = ${chunk ?? "8192.0_f64"};
    if chunk.fract() != 0.0 || chunk < 1.0 || chunk >= usize::MAX as f64 {
      ${emitThrow(`"http.${name}: expected a positive whole chunk size in range"`)}
    }
    let source = ${source};`;
}
