import { emitIteratorHandle } from "./emit-iterator-handle.js";
import { convertValue } from "./emit-union.js";

export function emitGeneratorFinally(expression, emitExpression) {
  const { protectedBody, cleanup, type } = expression;
  const fromBody = convertValue("item", protectedBody.type.result.element, type.element);
  const fromCleanup = convertValue("item", cleanup.type.result.element, type.element);
  return `{
    let mut protected = Some(${emitExpression(protectedBody, false)});
    let cleanup = ${emitExpression(cleanup, false)};
    let mut body = None;
    let mut cleanup_body = None;
    let mut failure = None;
    ${emitIteratorHandle(`std::iter::from_fn(move || {
      if let Some(start) = protected.as_ref() {
        let result = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| {
          let active = body.get_or_insert_with(|| start());
          let item = active.borrow_mut().next();
          item.map(|item| ${fromBody})
        }));
        match result {
          Ok(Some(item)) => return Some(item),
          Ok(None) => {},
          Err(payload) => failure = Some(payload),
        }
        body = None;
        protected = None;
      }
      let active = cleanup_body.get_or_insert_with(|| cleanup());
      let item = active.borrow_mut().next();
      if let Some(item) = item { return Some(${fromCleanup}); }
      if let Some(payload) = failure.take() { std::panic::resume_unwind(payload); }
      None
    })`)}
  }`;
}
