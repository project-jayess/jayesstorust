import { get, mutable, push } from "jayess:array";
import { startsWith } from "jayess:string";
import { addShape, expressionShape, shapeIds, unionShape } from "./shape-plan.js";
import { unknownTextChoices } from "./text-choices.js";
import { taskOperation } from "./task-shapes.js";

export const waitSyncTarget = "runtime::async_waitSync";

export function joinExpressionShapes(state, result, left, right, operator = "") {
  const plan = state.shapes;
  const children = mutable([expressionShape(plan, left), expressionShape(plan, right)]);
  result.shape = operator === "" ? unionShape(plan, children) : addShape(plan, "logical", "", operator, children);
  return result;
}

export function choiceExpressionShape(state, result, test, yes, no) {
  const plan = state.shapes;
  result.shape = addShape(plan, "choice", "", "", mutable([
    expressionShape(plan, test), expressionShape(plan, yes), expressionShape(plan, no),
  ]));
  return result;
}

export function projectExpressionShape(state, result, source, projection) {
  const left = expressionShape(state.shapes, source);
  if (left >= 0) { result.shape = addShape(state.shapes, projection, "", "", mutable([left])); }
  return result;
}

export function nullComparisonShape(state, result, left, right, operator) {
  if ((operator === "===" || operator === "!==") && (left.valueKind === "null" || right.valueKind === "null")) {
    const operand = left.valueKind === "null" ? right : left;
    return projectExpressionShape(state, result, operand, operator === "===" ? "is-null" : "non-null");
  }
  return result;
}

export function isSourceFunction(target) {
  return startsWith(target, "jayess_fn_");
}

export function tracksCallShape(target) {
  return isSourceFunction(target) || target === waitSyncTarget || taskOperation(target) !== "";
}

export function callExpressionShape(state, result, target, input) {
  if (target === waitSyncTarget && !input.hasSpread) {
    const task = get(input.items, 0);
    if (task !== null) { return projectExpressionShape(state, result, task, "await"); }
  }
  if (tracksCallShape(target) && !input.hasSpread) {
    const children = shapeIds();
    for (const item of input.items) { push(children, expressionShape(state.shapes, item)); }
    result.shape = addShape(state.shapes, "call", "", target, children);
  }
  return result;
}

export function invokedExpressionShape(state, result, callable, input, optional) {
  if (callable.shape < 0 || input.hasSpread) { return result; }
  const children = mutable([callable.shape]);
  for (const item of input.items) { push(children, expressionShape(state.shapes, item)); }
  result.shape = addShape(state.shapes, "invoke", "", "", children, unknownTextChoices, "", -1, optional);
  return result;
}
