import { convertValue } from "./emit-union.js";

export function emitGeneratorLoopUpdate(expression, emitExpression) {
  if (!expression.update) return { setup: "", advance: "" };
  const update = `let update = ${emitExpression(expression.update, false)};`;
  if (!expression.yieldUpdate) return { setup: update, advance: "if completed { update(); }" };
  const item = convertValue("item", expression.update.type.result.element, expression.type.element);
  // The body is already exhausted while an update is suspended.
  return {
    setup: `${update} let mut pending_update = None;`,
    advance: `if completed { pending_update = Some(update()); }
      if let Some(active) = &pending_update {
        if let Some(item) = active.borrow_mut().next() { return Some(${item}); }
      }
      drop(pending_update.take());`,
  };
}
