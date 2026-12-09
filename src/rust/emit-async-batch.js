import { isUnionType } from "../semantic/value-types.js";
import { emitDeferredLocalTask, emitLocalAwait, emitLocalTask } from "./emit-async-task.js";
import { emitAggregate, readField } from "./emit-object.js";
import { convertValue, matchUnion } from "./emit-union.js";
import { taskRejection } from "../semantic/task-rejections.js";
import { emitCaughtTypedThrow } from "./emit-typed-throw.js";
import { emitProtected } from "./emit-exceptions.js";

function settle(settlement, valueType, rejection, reasonType) {
  const fulfilled = emitAggregate(['std::rc::Rc::<str>::from("fulfilled")', "value", "None"]);
  const rejected = emitAggregate([
    'std::rc::Rc::<str>::from("rejected")',
    convertValue("()", "null", valueType),
    emitCaughtTypedThrow(rejection, reasonType),
  ]);
  return `match ${settlement} {
    Ok(value) => ${fulfilled},
    Err(payload) => ${rejected},
  }`;
}

export function emitBatchItem(code, input, output, operation) {
  const settled = operation !== "async.all";
  const valueType = settled ? output.fields[1][1] : output;
  const wait = (handle, task) => convertValue(emitLocalAwait(handle, operation), task.result, valueType);
  const value = isUnionType(input) ? matchUnion(code, input, "handle", wait) : wait(code, input);
  return settled ? settle(emitProtected(` ${value} `, true), valueType, taskRejection([input]), output.fields[2][1]) : value;
}

export function emitFixedBatchSnapshot(source, input) {
  const slots = input.fields.map(([index, type]) => `${readField("handles", { index, type })},`);
  return `let handles = ${source}; let slots = (${slots.join(" ")});`;
}

export function emitAsyncBatch(operation, source, input, output) {
  if (input.kind === "sequence") {
    const item = emitBatchItem("handle", input.element, output.element, operation);
    return emitDeferredLocalTask([source], ([handles]) => `
      let mut values = Vec::with_capacity(${handles}.len());
      for handle in ${handles}.iter().cloned() { values.push(${item}); }
      std::rc::Rc::new(values)`);
  }

  // Capture the handles before the caller can replace a slot in the source array.
  const values = input.fields.map(([index, type]) =>
    emitBatchItem(`slots.${index}`, type, output.fields[index][1], operation));
  return `{ ${emitFixedBatchSnapshot(source, input)} ${emitLocalTask(emitAggregate(values))} }`;
}
