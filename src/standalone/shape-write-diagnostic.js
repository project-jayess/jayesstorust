import { join, length, mutable, pop, push } from "jayess:array";
import { nodeFor } from "./shape-plan.js";
import { fieldKindMismatch, fieldKindMessage } from "./shape-validation.js";

function missingRecordFields(plan, id, fields) {
  const node = nodeFor(plan, id);
  if (node.tag === "union") {
    for (const child of node.children) {
      if (!missingRecordFields(plan, child, fields)) { return false; }
    }
    return length(node.children) > 0;
  }
  if (node.tag !== "missing-field") { return false; }
  const key = join(["'", node.target, "'"], "");
  for (const field of fields) {
    if (field === key) { return true; }
  }
  push(fields, key);
  return true;
}

export function writeDiagnostic(plan, target, incoming) {
  const fields = mutable([""]);
  pop(fields);
  if (missingRecordFields(plan, target, fields)) {
    return join(["Unknown object field ", join(fields, " or ")], "");
  }
  const expected = fieldKindMismatch(plan, target, incoming);
  return expected === "" ? "" : fieldKindMessage(plan, expected, incoming);
}
