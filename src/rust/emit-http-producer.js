import { emitLocalAwait } from "./emit-async-task.js";

export function emitHttpProducer(name, type) {
  const bytes = type === "bytes" ? "value.borrow().clone()" : "value.as_bytes().to_vec()";
  return `crate::JayessHttpSource::Local(Box::new(move || {
    let body = body.clone();
    Box::pin(async move {
      ${emitLocalAwait("body()", `http.${name} producer`)}.map(|value| ${bytes})
    })
  }))`;
}
