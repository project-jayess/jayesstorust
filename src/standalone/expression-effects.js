import { mutable } from "jayess:array";
import { addShape, expressionShape, nodeFor } from "./shape-plan.js";

export function observeExpressionEffect(state) {
  state.expressionEffects = state.expressionEffects + 1;
}

function representedEffects(plan, id) {
  const node = nodeFor(plan, id);
  if (node.tag === "opaque-effect") { return node.index; }
  if (node.tag === "stored" || node.tag === "mutable" || node.tag === "parameter" ||
      node.tag === "closure" || node.tag === "global" || node.tag === "value") { return 0; }
  var count = node.tag === "call" || node.tag === "invoke" || node.tag === "construct" || node.tag === "await" ? 1 : 0;
  for (const child of node.children) { count = count + representedEffects(plan, child); }
  return count;
}

export function retainExpressionEffects(state, mark, item) {
  const count = state.expressionEffects - mark;
  if (count !== 0 && representedEffects(state.shapes, item.shape) !== count) {
    const shape = expressionShape(state.shapes, item);
    item.shape = addShape(state.shapes, "opaque-effect", item.valueKind, item.classId,
      mutable([shape]), item.choices, "", count);
  }
  return item;
}
