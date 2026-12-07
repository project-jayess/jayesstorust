import { emitIteratorHandle } from "./emit-iterator-handle.js";
import { emitValueIterator } from "./emit-value-iterator.js";
import { emitGeneratorPull } from "./emit-generator-transfer.js";
import { rustType } from "./value-types.js";

export function emitGeneratorForEach(expression, emitExpression) {
  const { iteration, element } = expression.plan;
  const items = emitValueIterator("source", iteration, element);
  return `{
    let source = ${emitExpression(expression.iterable, false)};
    let iterate = ${emitExpression(expression.iteration, false)};
    let mut items = ${items};
    let mut current = None::<${rustType(expression.type)}>;
    ${emitIteratorHandle(`std::iter::from_fn(move || loop {
      if let Some(active) = &current {
        ${emitGeneratorPull(expression.offset)}
      }
      let _ = current.take();
      current = Some(iterate(items.next()?));
    })`)}
  }`;
}
