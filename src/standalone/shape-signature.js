import { get, join, length, mutable, pop, push } from "jayess:array";
import { nodeFor } from "./shape-plan.js";
import { quote } from "./rust-text.js";

export function shapeSignature(plan, id, depth) {
  if (id === -2) { return "!"; }
  if (id < 1) { return "?"; }
  const node = nodeFor(plan, id);
  if (depth >= 16 || ((node.tag === "callable" || node.tag === "task") && node.index >= 0)) { return ""; }
  if (node.tag === "value" || node.tag === "record-layout") {
    if (node.tag === "value" && (node.kind !== "string" || length(node.keys) === 0)) {
      return join([node.kind, ":", node.target], "");
    }
    const names = mutable([node.kind, ":"]);
    for (const key of node.keys) { push(names, quote(key)); }
    return join(names, "");
  }
  const parts = mutable([""]);
  pop(parts);
  var index = 0;
  for (const id of node.children) {
    const shape = shapeSignature(plan, id, depth + 1);
    if (shape === "") { return ""; }
    const key = get(node.keys, index);
    push(parts, key === null ? shape : join([quote(key), ":", shape], ""));
    index = index + 1;
  }
  return join([node.tag, ":", node.kind, ":", node.target, "[", join(parts, ","), "]"], "");
}

export function callShapeSignature(plan, target, inputs, receiver) {
  const object = shapeSignature(plan, receiver, 0);
  if (object === "") { return ""; }
  const parts = mutable([target, "(", object]);
  for (const id of inputs) {
    const shape = shapeSignature(plan, id, 0);
    if (shape === "") { return ""; }
    push(parts, ",");
    push(parts, shape);
  }
  push(parts, ")");
  return join(parts, "");
}
