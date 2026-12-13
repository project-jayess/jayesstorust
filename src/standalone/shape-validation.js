import { join, length, mutable, pop, push } from "jayess:array";
import { failAt } from "./diagnostic.js";
import { nodeFor } from "./shape-plan.js";
import { resolveShape } from "./resolve-shape.js";

export function commonShapeKind(plan, id) {
  const node = nodeFor(plan, id);
  if (node.tag !== "union") { return node.kind; }
  var kind = "";
  for (const child of node.children) {
    const candidate = commonShapeKind(plan, child);
    if (candidate === "" || (kind !== "" && kind !== candidate)) { return ""; }
    kind = candidate;
  }
  return kind;
}

function couldMatch(plan, id, expected) {
  const node = nodeFor(plan, id);
  if (node.tag !== "union") { return node.kind === "" || node.kind === expected; }
  for (const child of node.children) {
    if (couldMatch(plan, child, expected)) { return true; }
  }
  return false;
}

function collectKinds(plan, id, kinds) {
  const node = nodeFor(plan, id);
  if (node.tag === "union") {
    for (const child of node.children) { collectKinds(plan, child, kinds); }
  } else {
    for (const known of kinds) {
      if (known === node.kind) { return; }
    }
    push(kinds, node.kind);
  }
}

function mayAccept(plan, target, incoming) {
  const node = nodeFor(plan, target);
  if (node.tag !== "union") { return node.kind === "" || couldMatch(plan, incoming, node.kind); }
  for (const child of node.children) {
    if (mayAccept(plan, child, incoming)) { return true; }
  }
  return length(node.children) === 0;
}

export function fieldKindMismatch(plan, target, incoming) {
  if (mayAccept(plan, target, incoming)) { return ""; }
  const kinds = mutable([""]);
  pop(kinds);
  collectKinds(plan, target, kinds);
  return join(kinds, " or ");
}

export function fieldKindMessage(plan, expected, incoming) {
  const kinds = mutable([""]);
  pop(kinds);
  collectKinds(plan, incoming, kinds);
  return join(["Class field assignment requires ", expected, " values, got ", join(kinds, " or ")], "");
}

export function validateShapeAssignments(plan, layouts) {
  for (const check of plan.assignments) {
    const target = resolveShape(plan, layouts, check.target);
    const destination = nodeFor(plan, target);
    if (destination.kind === "" && destination.tag !== "union") { continue; }
    const incoming = resolveShape(plan, layouts, check.incoming);
    const mismatch = fieldKindMismatch(plan, target, incoming);
    if (mismatch !== "") { failAt(check.filename, check.line, check.column, fieldKindMessage(plan, mismatch, incoming)); }
  }
}
