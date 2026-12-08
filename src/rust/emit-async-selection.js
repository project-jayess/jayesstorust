import { isUnionType } from "../semantic/value-types.js";
import { emitAsyncTask, emitDeferredTask } from "./emit-async-task.js";
import { readField } from "./emit-object.js";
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
    if (operation === "async.race") return `crate::jayess_race(${inputs})`;
    const sourceTypes = input.kind === "array" ? input.fields.map(([, type]) => type) : [input.element];
    const reason = emitCaughtTypedThrow(taskRejection(sourceTypes), result.rejection.element);
    const rejectAll = emitTypedThrow("std::rc::Rc::new(reasons)", result.rejection);
    return `crate::jayess_any(${inputs}, |payload| ${reason}, |reasons| ${rejectAll})`;
  };
  if (input.kind === "sequence") {
    return emitDeferredTask([source], ([handles]) => select(
      `${handles}.iter().cloned().map(|handle| ${candidate("handle", input.element)}).collect()`));
  }
  const slots = input.fields.map(([index, type]) => `${readField("handles", { index, type })},`);
  const candidates = input.fields.map(([index, type]) => candidate(`slots.${index}`, type));
  return `{ let handles = ${source}; let slots = (${slots.join(" ")});
    ${emitAsyncTask(select(`vec![${candidates.join(", ")}]`))} }`;
}
