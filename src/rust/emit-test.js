import { iterationPlan } from "../semantic/check-iteration.js";
import { emitAsyncWait, emitDeferredTask } from "./emit-async-task.js";
import { emitAggregate, readField } from "./emit-object.js";
import { emitValueIterator } from "./emit-value-iterator.js";
import { exceptionMessage } from "./exception-payload.js";
import { rustType } from "./value-types.js";

export function emitTest(operation, args, types, result) {
  if (operation === "test.test") {
    const invoke = types[1].result?.kind === "asyncTask" ? emitAsyncWait("callback()", "test.run") : "callback()";
    const callback = `std::rc::Rc::new(move || { let _ = ${invoke}; }) as ${rustType(result.fields[1][1])}`;
    return `{ let name = ${args[0]}; let callback = ${args[1]}; ${emitAggregate(["name", callback])} }`;
  }
  return emitDeferredTask(args, ([source]) => emitRun(source, types[0], result.result));
}

function emitRun(source, cases, summary) {
  const plan = iterationPlan("of", cases);
  const resultType = summary.fields[3][1].element;
  const results = emitAggregate(["total as f64", "passed as f64", "(total - passed) as f64", "std::rc::Rc::new(results)"]);
  if (plan.iteration.types?.length === 0) {
    return `{ let total = 0; let passed = 0; let results: Vec<${rustType(resultType)}> = Vec::new(); ${results} }`;
  }
  const fields = plan.element.fields;
  const read = (index) => readField("case", { index, type: fields[index][1] });
  return `{
    let mut results = Vec::new();
    let mut passed = 0;
    for case in ${emitValueIterator(source, plan.iteration, plan.element)} {
      let name = ${read(0)};
      let callback = ${read(1)};
      let error = match std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| callback())) {
        Ok(()) => None,
        Err(payload) => match ${exceptionMessage("payload")} {
          Some(message) => Some(std::rc::Rc::<str>::from(message)),
          None => std::panic::resume_unwind(payload),
        },
      };
      let success = error.is_none();
      if success { passed += 1; }
      results.push(${emitAggregate(["name", "success", "!success", "error", "0.0_f64"])});
    }
    let total = results.len();
    ${results}
  }`;
}
