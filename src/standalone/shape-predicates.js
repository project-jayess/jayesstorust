import { length } from "jayess:array";
import { addShape, nodeFor } from "./shape-plan.js";

export function booleanShape(plan, truth) {
  return addShape(plan, "value", "boolean", truth === 1 ? "true" : truth === 0 ? "false" : "");
}

export function shapePredicate(plan, id, predicate) {
  const node = nodeFor(plan, id);
  if (node.tag === "union") {
    var result = -1;
    for (const child of node.children) {
      const candidate = shapePredicate(plan, child, predicate);
      if (candidate < 0 || (result >= 0 && result !== candidate)) { return -1; }
      result = candidate;
    }
    return result;
  }
  if (node.kind === "") { return -1; }
  if (predicate === "is-null") { return node.kind === "null" ? 1 : 0; }
  if (node.kind === "null") { return 0; }
  if (node.kind === "boolean" || node.kind === "number") {
    return node.target === "true" ? 1 : node.target === "false" ? 0 : -1;
  }
  if (node.kind === "string" && length(node.keys) > 0) {
    var result = -1;
    for (const text of node.keys) {
      const candidate = text === "" ? 0 : 1;
      if (result >= 0 && result !== candidate) { return -1; }
      result = candidate;
    }
    return result;
  }
  return -1;
}

export function projectPredicate(plan, id, tag) {
  const truth = shapePredicate(plan, id, tag === "not" ? "truth" : "is-null");
  return booleanShape(plan, truth < 0 || tag === "is-null" ? truth : 1 - truth);
}
