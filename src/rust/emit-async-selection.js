import { isUnionType } from "../semantic/value-types.js";
import { emitDeferredLocalTask, emitLocalTask } from "./emit-async-task.js";
import { emitFixedBatchSnapshot } from "./emit-async-batch.js";
import { convertValue, matchUnion } from "./emit-union.js";
import { taskRejection } from "../semantic/task-rejections.js";
import { emitCaughtTypedThrow, emitTypedThrow } from "./emit-typed-throw.js";

export function emitAsyncSelection(operation, source, input, result) {
  const candidate = (code, type) => {
    const item = (handle, task) =>
      `crate::jayess_selection_candidate(${handle}, |value| ${convertValue("value", task.result, result.result)}, "${operation}")`;
    return isUnionType(type) ? matchUnion(code, type, "handle", item) : item(code, type);
  };
  const select = (inputs) => {
    if (operation === "async.race") return `crate::jayess_race(${inputs}).await`;
    const sourceTypes = input.kind === "array" ? input.fields.map(([, type]) => type) : [input.element];
    const reason = emitCaughtTypedThrow(taskRejection(sourceTypes), result.rejection.element);
    const rejectAll = emitTypedThrow("std::rc::Rc::new(reasons)", result.rejection);
    return `crate::jayess_any(${inputs}, |payload| ${reason}, |reasons| ${rejectAll}).await`;
  };
  if (input.kind === "sequence") {
    return emitDeferredLocalTask([source], ([handles]) => select(
      `${handles}.iter().cloned().map(|handle| ${candidate("handle", input.element)}).collect()`));
  }
  const candidates = input.fields.map(([index, type]) => candidate(`slots.${index}`, type));
  return `{ ${emitFixedBatchSnapshot(source, input)}
    ${emitLocalTask(select(`vec![${candidates.join(", ")}]`))} }`;
}
