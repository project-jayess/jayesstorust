import { get, join, length, mutable, pop, push } from "jayess:array";
import { peek } from "./cursor.js";
import { unknownTextChoices } from "./text-choices.js";

export function shapeIds() {
  const ids = mutable([-1]);
  pop(ids);
  return ids;
}

const noChildren = shapeIds();

function shapeNode(tag = "", kind = "", target = "", children = noChildren, keys = unknownTextChoices, owner = "",
  index = -1, optional = false) {
  return { tag, kind, target, children, keys, owner, index, optional, invalidated: false };
}

export function shapePlan(fields, bodyBlocks) {
  const nodes = mutable([shapeNode()]);
  const bindings = mutable([{ target: "", result: -1, kind: "", block: -1 }]);
  const assignments = mutable([{ filename: "", line: 0, column: 0, target: -1, incoming: -1 }]);
  pop(bindings);
  pop(assignments);
  return { nodes, bindings, assignments, fields, bodyBlocks, examples: shapeIds(), nextCallable: 0 };
}

export function closureShapeTarget(plan) {
  const target = plan.nextCallable;
  plan.nextCallable = target + 1;
  return join(["closure_", target], "");
}

export function addShape(plan, tag, kind = "", target = "", children = noChildren, keys = unknownTextChoices,
  owner = "", index = -1, optional = false) {
  const id = length(plan.nodes);
  push(plan.nodes, shapeNode(tag, kind, target, children, keys, owner, index, optional));
  return id;
}

export function nodeFor(plan, id) {
  return get(plan.nodes, id < 1 ? 0 : id) ?? shapeNode();
}

export function expressionShape(plan, item) {
  if (item.shape >= 0) { return item.shape; }
  return item.valueKind === "" ? -1 : addShape(plan, "value", item.valueKind, item.classId, noChildren, item.choices);
}

export function unionShape(plan, children) {
  const count = length(children);
  if (count === 0) { return -1; }
  if (count === 1) { return get(children, 0) ?? -1; }
  return addShape(plan, "union", "", "", children);
}

export function shapeBinding(plan, target, result, kind, block = -1) {
  push(plan.bindings, { target, result, kind, block });
}

export function findShapeBinding(plan, target) {
  for (const binding of plan.bindings) {
    if (binding.target === target) { return binding; }
  }
  return { target: "", result: -1, kind: "", block: -1 };
}

export function invalidateBindingShape(plan, id) {
  const node = nodeFor(plan, id);
  if (node.tag === "parameter" || node.tag === "mutable") { node.invalidated = true; }
}

export function recordShapeAssignment(state, left, right) {
  if (left.shape < 0 || (left.valueKind !== "" && right.valueKind !== "")) { return; }
  const member = nodeFor(state.shapes, left.shape);
  const target = addShape(state.shapes, "field-write", "", "", member.children, member.keys, member.owner);
  const token = peek(state.syntax);
  const index = length(state.shapes.assignments);
  push(state.shapes.assignments, { filename: state.syntax.filename, line: token.line, column: token.column,
    target, incoming: expressionShape(state.shapes, right) });
  rememberBodyStep(state, "write", index);
}

export function rememberBodyStep(state, kind, id = -1, yes = -1, no = -1) {
  if (!state.bodyChecks) { return; }
  const steps = get(state.shapes.bodyBlocks, state.bodyBlock);
  if (steps !== null) { push(steps, { kind, id, yes, no }); }
}

export function parameterShape(plan, target, index, fallback) {
  return addShape(plan, "parameter", "", target, fallback, unknownTextChoices, "", index);
}

export function shapeExample(plan, item) {
  const index = length(plan.examples);
  push(plan.examples, expressionShape(plan, item));
  return index;
}

export function storedExpressionShape(plan, id, writable = false) {
  return id < 0 ? id : addShape(plan, writable ? "mutable" : "stored", "", "", mutable([id]));
}

export function recordLayoutShape(plan, keys) {
  return addShape(plan, "record-layout", "record", "", noChildren, keys);
}
