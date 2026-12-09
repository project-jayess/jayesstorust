import { rustType } from "./value-types.js";
import { convertValue } from "./emit-union.js";
import { emitIteratorHandle } from "./emit-iterator-handle.js";
import { emitValueIterator } from "./emit-value-iterator.js";
import { generatorReturnValue } from "./emit-generator-transfer.js";
import { emitGeneratorDelegatedReturn } from "./emit-generator-delegated-return.js";

function emitStepIterator(step, element, itemType) {
  const empty = `{ let _ = step(); Box::new(std::iter::empty::<${itemType}>()) }`;
  if (step.completion) return empty;
  if (!step.delegate) return `Box::new(std::iter::once(${convertValue("step()", step.type.result, element)}))`;
  const plan = step.iteration;
  if (step.delegateReturn) return emitGeneratorDelegatedReturn(plan, element, itemType);
  if (plan.iteration.types?.length === 0) return empty;
  const iterator = emitValueIterator("source", plan.iteration, plan.element, step.forwardsInput);
  return `{ let source = step();
    Box::new((${iterator}).map(|item| ${convertValue("item", plan.element, element)})) }`;
}

export function emitGenerator(expression, emitExpression) {
  const { element } = expression.type;
  const itemType = rustType(element);
  const steps = expression.steps.map((step) =>
    `{ let step = ${emitExpression(step, false)}; Box::new(move || ${emitStepIterator(step, element, itemType)}) }`);
  return `{
    let steps: Vec<Box<dyn FnOnce() -> Box<dyn Iterator<Item = ${itemType}>>>> = vec![${steps.join(", ")}];
    let mut pending = Some(steps.into_iter().flat_map(|step| step()));
    ${expression.root ? `let completion = std::rc::Rc::new(std::cell::RefCell::new(crate::JayessCompletion::Null));
      let returned = completion.clone();` : ""}
    ${emitIteratorHandle(`std::iter::from_fn(move || {
      let items = pending.as_mut()?;
      match std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| items.next())) {
        Ok(item) => item,
        Err(payload) => {
          pending = None;
          ${expression.root ? `if let Some(value) = ${generatorReturnValue("payload")} {
            *returned.borrow_mut() = value;
            return None;
          }` : ""}
          std::panic::resume_unwind(payload);
        },
      }
    })`, expression.root ? "completion" : undefined, Boolean(expression.root))}
  }`;
}
