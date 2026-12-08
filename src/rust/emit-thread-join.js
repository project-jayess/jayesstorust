import { nullable } from "../semantic/value-types.js";
import { rejectionReason } from "../semantic/task-rejections.js";
import { emitAggregate } from "./emit-object.js";
import { threadValue } from "./emit-thread-values.js";
import { convertValue } from "./emit-union.js";
import { exceptionMessage } from "./exception-payload.js";
import { emitJoinedWorkerOutcome } from "./emit-worker-rejection.js";

export function emitThreadJoin(handle, type, checked) {
  const { result, throws } = type;
  const take = `let handle = ${handle}; let worker = handle.borrow_mut().take().expect("Jayess thread already joined");`;
  if (!checked) {
    const joined = throws === undefined ? threadValue("value", result, false) : emitJoinedWorkerOutcome(result, throws);
    return `{ ${take}
      match worker.join() {
        Ok(value) => ${joined},
        Err(error) if ${exceptionMessage("error")}.is_some() => std::panic::resume_unwind(error),
        Err(_) => panic!("Jayess worker panicked"),
      }
    }`;
  }
  const success = convertValue(threadValue("value", result, false), result, nullable(result));
  const missing = result === "null" ? "()" : "None";
  const errorType = nullable(rejectionReason(throws));
  const failure = (value, type) => emitAggregate(["false", missing, convertValue(value, type, errorType)]);
  const completed = emitAggregate(["true", success, "None"]);
  const joined = throws === undefined ? completed : `match value {
      Ok(value) => ${completed},
      Err(reason) => ${failure(threadValue("reason", throws, false), throws)},
    }`;
  return `{ ${take}
    match worker.join() {
      Ok(value) => ${joined},
      Err(error) => {
        let message = ${exceptionMessage("error")}
          .or_else(|| error.downcast_ref::<String>().map(String::as_str))
          .or_else(|| error.downcast_ref::<&str>().copied()).unwrap_or("Jayess worker panicked");
        ${failure("std::rc::Rc::<str>::from(message)", "string")}
      }
    }
  }`;
}
