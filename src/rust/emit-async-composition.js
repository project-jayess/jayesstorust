import { isNullableType, isUnionType } from "../semantic/value-types.js";
import { emitDeferredLocalTask, emitDeferredTask, emitLocalAwait } from "./emit-async-task.js";
import { convertValue, matchUnion } from "./emit-union.js";
import { emitAsyncRetry } from "./emit-async-retry.js";
import { emitCaughtTypedThrow, emitTypedThrow } from "./emit-typed-throw.js";
import { rejectionReason } from "../semantic/task-rejections.js";
import { emitProtected } from "./emit-exceptions.js";

function callbackResult(code, type, operation, finish) {
  if (isNullableType(type)) {
    const present = callbackResult("outcome", type.inner, operation, finish);
    return `match ${code} { Some(outcome) => ${present}, None => ${finish("()", "null")} }`;
  }
  if (isUnionType(type)) {
    return matchUnion(code, type, "outcome", (value, member) => callbackResult(value, member, operation, finish));
  }
  return type?.kind === "asyncTask" ? finish(emitLocalAwait(code, operation), type.result) : finish(code, type);
}

function emitRecovery(settlement, callback, sourceType, callbackType, result) {
  const finish = (value, type) => convertValue(value, type, result);
  const reason = rejectionReason(sourceType.rejection);
  const argument = convertValue("reason", reason, callbackType.parameters[0]);
  const run = callbackResult(`${callback}(${argument})`, callbackType.result, "async.catchError", finish);
  return `match ${settlement} {
    Ok(value) => ${finish("value", sourceType.result)},
    Err(payload) => {
      let reason = ${emitCaughtTypedThrow(sourceType.rejection, reason)};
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
  if (operation === "async.resolved" || operation === "async.rejected") {
    const readiness = "crate::JayessTaskReadiness::At { when: std::time::Instant::now(), dispatch: None }";
    return emitDeferredTask(args, ([value]) => operation === "async.resolved" ? value : emitTypedThrow(value, types[0]), readiness);
  }
  if (operation === "async.retry") {
    const invoke = callbackResult("callback()", types[0].result, operation,
      (value, type) => convertValue(value, type, result.result));
    return emitAsyncRetry(args, invoke, result.rejection !== undefined);
  }
  return emitDeferredLocalTask(args, ([input, callback]) => {
    const [sourceType, callbackType] = types;
    const wait = emitLocalAwait(input, operation);
    const settlement = emitProtected(` ${wait} `, true);
    if (operation === "async.catchError") return emitRecovery(settlement, callback, sourceType, callbackType, result.result);
    if (operation === "async.finallyDo") return emitCleanup(settlement, callback, callbackType, operation);
    throw new Error(`Unknown async composition operation '${operation}'`);
  });
}
