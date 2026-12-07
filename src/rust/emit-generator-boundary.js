import { emitGeneratorPull } from "./emit-generator-transfer.js";
import { emitIteratorHandle } from "./emit-iterator-handle.js";
import { emitValueIterator } from "./emit-value-iterator.js";

export function emitGeneratorBoundary(expression, emitExpression) {
  const { plan } = expression;
  const iterator = emitValueIterator("selected", plan.iteration, plan.element);
  return `{
    let create = ${emitExpression(expression.factory, false)};
    let selected = create();
    let mut active_slot = Some(${emitIteratorHandle(iterator)});
    ${emitIteratorHandle(`std::iter::from_fn(move || {
      // Remove the iterator before pulling so a break permanently ends this scope.
      let current = active_slot.take()?;
      let active = &current;
      let item = (|| {
        ${emitGeneratorPull(expression.offset)}
        None
      })();
      if item.is_some() { active_slot = Some(current); }
      item
    })`)}
  }`;
}
