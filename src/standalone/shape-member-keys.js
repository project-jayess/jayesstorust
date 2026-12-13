import { length } from "jayess:array";
import { nodeFor } from "./shape-plan.js";
import { mergeTextChoices, unknownTextChoices } from "./text-choices.js";

export function resolvedMemberKeys(plan, id) {
  const node = nodeFor(plan, id);
  if (node.tag !== "union") { return node.kind === "string" ? node.keys : unknownTextChoices; }
  var keys = unknownTextChoices;
  for (const child of node.children) {
    const next = resolvedMemberKeys(plan, child);
    if (length(next) === 0) { return unknownTextChoices; }
    keys = length(keys) === 0 ? next : mergeTextChoices(keys, next);
  }
  return keys;
}
