import { nullable } from "../semantic/value-types.js";
import { emitAggregate } from "./emit-object.js";
import { threadValue } from "./emit-thread-values.js";
import { convertValue } from "./emit-union.js";
import { exceptionMessage } from "./exception-payload.js";

export function emitThreadJoin(handle, result, checked) {
  const take = `let handle = ${handle}; let worker = handle.borrow_mut().take().expect("Jayess thread already joined");`;
  if (!checked) {
    return `{ ${take}
      match worker.join() {
        Ok(value) => ${threadValue("value", result, false)},
        Err(error) if ${exceptionMessage("error")}.is_some() => std::panic::resume_unwind(error),
        Err(_) => panic!("Jayess worker panicked"),
      }
    }`;
  }
  const success = convertValue(threadValue("value", result, false), result, nullable(result));
  const missing = result === "null" ? "()" : "None";
  return `{ ${take}
    match worker.join() {
      Ok(value) => ${emitAggregate(["true", success, "None"])},
      Err(error) => {
        let message = ${exceptionMessage("error")}
          .or_else(|| error.downcast_ref::<String>().map(String::as_str))
          .or_else(|| error.downcast_ref::<&str>().copied()).unwrap_or("Jayess worker panicked");
        ${emitAggregate(["false", missing, "Some(std::rc::Rc::<str>::from(message))"])}
      }
    }
  }`;
}
