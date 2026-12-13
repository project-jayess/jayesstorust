import { join, length, mutable, pop, push } from "jayess:array";
import { includes } from "jayess:string";
import { ahead, peek } from "./cursor.js";
import { nodeFor, rememberBodyStep } from "./shape-plan.js";

function shapeBodySteps() {
  const steps = mutable([{ kind: "", id: -1, yes: -1, no: -1 }]);
  pop(steps);
  return steps;
}

export function shapeBodyBlocks() {
  const blocks = mutable([shapeBodySteps()]);
  pop(blocks);
  return blocks;
}

export function supportedBodyStep(syntax) {
  const head = peek(syntax);
  if (ahead(syntax, 1).text === ":") { return false; }
  if (head.kind !== "word") { return true; }
  return !includes(" for while do switch try break continue ", join([" ", head.text, " "], ""));
}

export function rememberBodyCall(state, expression) {
  if (!state.bodyChecks) { return; }
  const node = nodeFor(state.shapes, expression.shape);
  if (node.tag === "call" || node.tag === "invoke" || node.tag === "await" || node.tag === "choice") {
    rememberBodyStep(state, "call", expression.shape);
  }
}

export function nextBodyBlock(plan) {
  const block = length(plan.bodyBlocks);
  push(plan.bodyBlocks, shapeBodySteps());
  return block;
}
