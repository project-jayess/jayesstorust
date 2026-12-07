import { emitAsyncTask, emitAsyncWait } from "./emit-async-task.js";
import { emitAggregate, readField } from "./emit-object.js";
import { convertValue } from "./emit-union.js";
import { rustType } from "./value-types.js";

export function emitTimerCallback(operation, args, types, result) {
  if (operation === "timers.runNext") return "crate::jayess_timer_run_next()";
  if (operation.startsWith("timers.clear")) {
    const token = readField(args[0], { index: 1, type: "timerToken" });
    return `crate::jayess_timer_clear(&${token})`;
  }
  const inputs = ["callback", "delay", ...(args.length === 3 ? ["arguments"] : [])];
  const fields = types[2]?.fields ?? [];
  const names = fields.map((_, index) => `timer_arg_${index}`);
  const snapshot = fields.map(([, type], index) =>
    `let ${names[index]} = ${readField("arguments", { index, type })};`).join(" ");
  const passed = fields.map(([, type], index) =>
    convertValue(`${names[index]}.clone()`, type, types[0].parameters[index]));
  const valueType = result.fields[0][1].result;
  const empty = convertValue("()", "null", valueType);
  const call = `callback(${passed.join(", ")})`;
  const callbackResult = types[0].result;
  const asynchronous = callbackResult?.kind === "asyncTask";
  const value = convertValue(asynchronous ? emitAsyncWait(call, operation) : call,
    asynchronous ? callbackResult.result : callbackResult, valueType);
  return `{
    let (${inputs.join(", ")}) = (${args.join(", ")});
    ${snapshot}
    let result = std::rc::Rc::new(std::cell::RefCell::new(${empty}));
    let stored = result.clone();
    let token = crate::jayess_timer_schedule(delay, ${operation === "timers.setInterval"}, move || {
        let value: ${rustType(valueType)} = ${value};
        *stored.borrow_mut() = value;
    });
    let waiting = token.clone();
    let done = ${emitAsyncTask("{ crate::jayess_timer_wait(&waiting); let value = result.borrow().clone(); value }")};
    ${emitAggregate(["done", "token"])}
  }`;
}
