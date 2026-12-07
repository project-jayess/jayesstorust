import { isNullableType, isUnionType } from "../semantic/value-types.js";
import { emitAsyncWait, emitDeferredTask } from "./emit-async-task.js";
import { emitThrow } from "./emit-exceptions.js";
import { convertValue, matchUnion } from "./emit-union.js";
import { exceptionMessage } from "./exception-payload.js";
import { emitAsyncRetry } from "./emit-async-retry.js";

function callbackResult(code, type, operation, finish) {
  if (isNullableType(type)) {
    const present = callbackResult("outcome", type.inner, operation, finish);
    return `match ${code} { Some(outcome) => ${present}, None => ${finish("()", "null")} }`;
  }
  if (isUnionType(type)) {
    return matchUnion(code, type, "outcome", (value, member) => callbackResult(value, member, operation, finish));
  }
  return type?.kind === "asyncTask" ? finish(emitAsyncWait(code, operation), type.result) : finish(code, type);
}

function emitRecovery(settlement, callback, sourceType, callbackType, result) {
  const finish = (value, type) => convertValue(value, type, result);
  const argument = convertValue("reason", "string", callbackType.parameters[0]);
  const run = callbackResult(`${callback}(${argument})`, callbackType.result, "async.catchError", finish);
  return `match ${settlement} {
    Ok(value) => ${finish("value", sourceType.result)},
    Err(payload) => {
      let reason = match ${exceptionMessage("payload")} {
        Some(message) => std::rc::Rc::<str>::from(message),
        None => std::panic::resume_unwind(payload),
      };
      ${run}
    },
  }`;
}

function emitCleanup(settlement, callback, callbackType, operation) {
  const cleanup = callbackResult(`${callback}()`, callbackType.result, operation, (value) => `{ let _ = ${value}; }`);
  return `{ let settlement = ${settlement};
    ${cleanup};
    match settlement { Ok(value) => value, Err(payload) => std::panic::resume_unwind(payload) }
  }`;
}

export function emitAsyncComposition(operation, args, types, result) {
  if (operation === "async.retry") {
    const invoke = callbackResult("callback()", types[0].result, operation,
      (value, type) => convertValue(value, type, result.result));
    return emitAsyncRetry(args, invoke);
  }
  return emitDeferredTask(args, ([input, callback]) => {
    if (operation === "async.resolved") return input;
    if (operation === "async.rejected") return `{ ${emitThrow(input)} }`;
    const [sourceType, callbackType] = types;
    const wait = emitAsyncWait(input, operation);
    const settlement = `std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| ${wait}))`;
    if (operation === "async.catchError") return emitRecovery(settlement, callback, sourceType, callbackType, result.result);
    if (operation === "async.finallyDo") return emitCleanup(settlement, callback, callbackType, operation);
    throw new Error(`Unknown async composition operation '${operation}'`);
  });
}
