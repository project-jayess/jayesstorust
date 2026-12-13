import { length, mutable, pop, push } from "jayess:array";
import { nodeFor, shapeIds, unionShape } from "./shape-plan.js";
import { shapeSignature } from "./shape-signature.js";

export const noShapeResult = -2;

function summary(key = "") {
  return { key, active: false, recursive: false, result: noShapeResult, alternatives: shapeIds() };
}

export function recursiveShapes() {
  const rows = mutable([summary()]);
  pop(rows);
  return rows;
}

export function callShapeSummary(rows, signature) {
  if (signature === "") { return summary(); }
  for (const row of rows) {
    if (row.key === signature) { return row; }
  }
  const row = summary(signature);
  push(rows, row);
  return row;
}

export function resolvedUnion(plan, ids) {
  const results = shapeIds();
  for (const id of ids) {
    if (id !== noShapeResult) { push(results, id); }
  }
  return length(results) === 0 ? noShapeResult : unionShape(plan, results);
}

function addResult(plan, alternatives, id) {
  if (id === noShapeResult) { return true; }
  const node = nodeFor(plan, id);
  if (node.tag === "union") {
    for (const child of node.children) {
      if (!addResult(plan, alternatives, child)) { return false; }
    }
    return true;
  }
  const signature = shapeSignature(plan, id, 0);
  if (id < 1 || signature === "") { return false; }
  for (const prior of alternatives) {
    if (shapeSignature(plan, prior, 0) === signature) { return true; }
  }
  push(alternatives, id);
  return length(alternatives) <= 32;
}

export function extendCallShape(plan, row, result) {
  if (row.result === -1) { return false; }
  const before = length(row.alternatives);
  if (!addResult(plan, row.alternatives, result)) {
    row.result = -1;
    return true;
  }
  if (length(row.alternatives) === before) { return false; }
  const results = shapeIds();
  for (const id of row.alternatives) { push(results, id); }
  row.result = unionShape(plan, results);
  return true;
}
