import { isUnionType } from "../semantic/value-types.js";
import { emitAsyncTask, emitAsyncWait, emitDeferredTask } from "./emit-async-task.js";
import { emitAggregate, readField } from "./emit-object.js";
import { convertValue, matchUnion } from "./emit-union.js";
import { exceptionMessage } from "./exception-payload.js";

function settle(wait, valueType) {
  const fulfilled = emitAggregate(['std::rc::Rc::<str>::from("fulfilled")', "value", "None"]);
  const rejected = emitAggregate([
    'std::rc::Rc::<str>::from("rejected")',
    convertValue("()", "null", valueType),
    "Some(std::rc::Rc::<str>::from(message))",
  ]);
  return `match std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| ${wait})) {
    Ok(value) => ${fulfilled},
    Err(payload) => {
      let message = match ${exceptionMessage("payload")} {
        Some(message) => message,
        None => std::panic::resume_unwind(payload),
      };
      ${rejected}
    },
  }`;
}

function collectItem(code, input, output, operation) {
  const settled = operation === "async.allSettled";
  const valueType = settled ? output.fields[1][1] : output;
  const wait = (handle, task) => convertValue(emitAsyncWait(handle, operation), task.result, valueType);
  const value = isUnionType(input) ? matchUnion(code, input, "handle", wait) : wait(code, input);
  return settled ? settle(value, valueType) : value;
}

export function emitAsyncBatch(operation, source, input, output) {
  if (input.kind === "sequence") {
    const item = collectItem("handle", input.element, output.element, operation);
    return emitDeferredTask([source], ([handles]) =>
      `std::rc::Rc::new(${handles}.iter().cloned().map(|handle| ${item}).collect::<Vec<_>>())`);
  }

  // Capture the handles before the caller can replace a slot in the source array.
  const slots = input.fields.map(([index, type]) => `${readField("handles", { index, type })},`);
  const values = input.fields.map(([index, type]) =>
    collectItem(`slots.${index}`, type, output.fields[index][1], operation));
  return `{ let handles = ${source}; let slots = (${slots.join(" ")}); ${emitAsyncTask(emitAggregate(values))} }`;
}
