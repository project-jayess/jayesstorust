import { iterationPlan } from "../semantic/check-iteration.js";
import { isUnionType } from "../semantic/value-types.js";
import { emitAggregate } from "./emit-object.js";
import { emitThreadJoin } from "./emit-thread-join.js";
import { emitThreadSpawn } from "./emit-thread.js";
import { convertValue, matchUnion } from "./emit-union.js";
import { emitValueIterator } from "./emit-value-iterator.js";
import { rustType } from "./value-types.js";

export function emitWorkerBatch(batch, emitExpression) {
  return emitAggregate(batch.map(({ worker, input }) =>
    emitThreadSpawn(worker, emitExpression(input, false), input.type)));
}

export function emitJoinAll(input, type, result) {
  const plan = iterationPlan("of", type);
  const output = `Vec::<${rustType(result.element)}>::new()`;
  if (plan.iteration.types?.length === 0) return `{ let _ = ${input}; std::rc::Rc::new(${output}) }`;
  const join = (handle, type) =>
    convertValue(emitThreadJoin(handle, type.result, false), type.result, result.element);
  const item = isUnionType(plan.element) ? matchUnion("item", plan.element, "handle", join) : join("item", plan.element);
  return `{
    let handles = ${input};
    let mut results = ${output};
    let mut first_error = None;
    for item in ${emitValueIterator("handles", plan.iteration, plan.element)} {
      match std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| ${item})) {
        Ok(value) => results.push(value),
        Err(error) if first_error.is_none() => first_error = Some(error),
        Err(_) => {}
      }
    }
    if let Some(error) = first_error { std::panic::resume_unwind(error); }
    std::rc::Rc::new(results)
  }`;
}
