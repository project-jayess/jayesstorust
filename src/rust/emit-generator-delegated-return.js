import { convertValue, matchUnion } from "./emit-union.js";
import { emitValueIterator } from "./emit-value-iterator.js";
import { emitGeneratorCompletion } from "./emit-generator-transfer.js";

function completionHandle(source, iteration) {
  if (iteration.kind === "iterator") return `Some(${source}.borrow().completion.clone())`;
  if (iteration.kind === "mixed") {
    return matchUnion(`&${source}`, iteration.type, "arm", (arm, member) =>
      completionHandle(arm, iteration.alternatives[iteration.type.members.indexOf(member)].iteration));
  }
  return "None";
}

export function emitGeneratorDelegatedReturn(plan, element, itemType) {
  const { iteration } = plan;
  const items = iteration.types?.length === 0 ? `std::iter::empty::<${itemType}>()`
    : `(${emitValueIterator("source", iteration, plan.element, true)}).map(|item| ${convertValue("item", plan.element, element)})`;
  return `{
    let source = step();
    let returned: Option<std::rc::Rc<std::cell::RefCell<crate::JayessCompletion>>> = ${completionHandle("source", iteration)};
    let mut items = ${items};
    Box::new(std::iter::from_fn(move || {
      if let Some(item) = items.next() { return Some(item); }
      let completion = returned.as_ref().map(|value| value.borrow().clone())
        .unwrap_or(crate::JayessCompletion::Null);
      ${emitGeneratorCompletion("completion")}
    }))
  }`;
}
