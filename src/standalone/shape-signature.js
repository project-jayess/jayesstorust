import { get, join, length, mutable, pop, push } from "jayess:array";
import { nodeFor } from "./shape-plan.js";
import { quote } from "./rust-text.js";

function valueSignature(node) {
  if (node.tag === "value" && (node.kind !== "string" || length(node.keys) === 0)) {
    return join([node.kind, ":", node.target], "");
  }
  const names = mutable([node.kind, ":"]);
  for (const key of node.keys) { push(names, quote(key)); }
  return join(names, "");
}

function pushSignatureChildren(pending, node, depth) {
  push(pending, { id: -1, depth: -1, text: "]" });
  for (var index = length(node.children) - 1; index >= 0; index = index - 1) {
    push(pending, { id: get(node.children, index) ?? -1, depth, text: "" });
    const key = get(node.keys, index);
    if (key !== null) { push(pending, { id: -1, depth: -1, text: join([quote(key), ":"], "") }); }
    if (index > 0) { push(pending, { id: -1, depth: -1, text: "," }); }
  }
}

export function shapeSignature(plan, id, depth) {
  const pending = mutable([{ id, depth, text: "" }]);
  const parts = mutable([""]);
  while (length(pending) > 0) {
    const entry = pop(pending);
    if (entry === null) { break; }
    if (entry.depth < 0) { push(parts, entry.text); continue; }
    if (entry.id < 1) { push(parts, entry.id === -2 ? "!" : "?"); continue; }
    const node = nodeFor(plan, entry.id);
    if (node.tag === "reference") {
      push(parts, join(["ref:", entry.id], ""));
      continue;
    }
    if (entry.depth >= 16 || ((node.tag === "callable" || node.tag === "task") && node.index >= 0)) { return ""; }
    if (node.tag === "value" || node.tag === "record-layout") {
      push(parts, valueSignature(node));
    } else {
      push(parts, join([node.tag, ":", node.kind, ":", node.target, "["], ""));
      pushSignatureChildren(pending, node, entry.depth + 1);
    }
  }
  return join(parts, "");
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
