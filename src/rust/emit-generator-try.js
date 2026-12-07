import { emitIteratorHandle } from "./emit-iterator-handle.js";
import { exceptionMessage } from "./exception-payload.js";
import { convertValue } from "./emit-union.js";
import { rustType } from "./value-types.js";

export function emitGeneratorTry(expression, emitExpression) {
  const { protectedBody, handler, type } = expression;
  const fromHandler = convertValue("item", handler.type.result.element, type.element);
  const fromBody = convertValue("item", protectedBody.type.result.element, type.element);
  return `{
    let protected = ${emitExpression(protectedBody, false)};
    let handle = ${emitExpression(handler, false)};
    let mut body = None;
    let mut handler = None::<${rustType(handler.type.result)}>;
    ${emitIteratorHandle(`std::iter::from_fn(move || {
      if handler.is_none() {
        let result = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| {
          let active = body.get_or_insert_with(|| protected());
          let item = active.borrow_mut().next();
          item.map(|item| ${fromBody})
        }));
        match result {
          Ok(item) => return item,
          Err(payload) => {
            let reason = match ${exceptionMessage("payload")} {
              Some(message) => std::rc::Rc::<str>::from(message),
              None => std::panic::resume_unwind(payload),
            };
            body = None;
            handler = Some(handle(reason));
          },
        }
      }
      let item = handler.as_ref()?.borrow_mut().next();
      item.map(|item| ${fromHandler})
    })`)}
  }`;
}
