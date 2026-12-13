import { mutable, pop, push } from "jayess:array";
import { addShape, expressionShape, shapeIds } from "./shape-plan.js";

export function literalEvidence() {
  const keys = mutable([""]);
  pop(keys);
  return { keys, children: shapeIds(), complete: true };
}

export function recordLiteralEntry(plan, evidence, key, content, record) {
  if (record) {
    for (const existing of evidence.keys) {
      if (existing === key) { evidence.complete = false; }
    }
    push(evidence.keys, key);
  }
  push(evidence.children, expressionShape(plan, content));
}

export function literalShape(plan, evidence, kind) {
  return evidence.complete ? addShape(plan, "literal", kind, "", evidence.children, evidence.keys) : -1;
}
