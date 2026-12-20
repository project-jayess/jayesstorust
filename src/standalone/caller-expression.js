import { length } from "jayess:array";
import { lexicalShapeFrame } from "./shape-frames.js";
import { nodeFor } from "./shape-plan.js";
import { resolveShapeFrom } from "./resolve-shape.js";
import { residentShape } from "./shape-projection.js";
import { resolvedMemberKeys } from "./shape-member-keys.js";
import { shapePredicate } from "./shape-predicates.js";
import { callerBinding, forgetCallerEffects } from "./caller-memory.js";
import { callerOutcome } from "./caller-outcome.js";

export function callerSummary(context, id, frame) {
  if (id < 0) { return -1; }
  const shape = nodeFor(context.plan, id);
  if (shape.tag === "value" || shape.tag === "callable" || shape.tag === "reference") { return id; }
  // This summary runs within the caller walk. Reserve solver depth for the independent layout pass.
  const resolved = resolveShapeFrom(context.plan, context.layouts, id, context.frames, frame, true, 12);
  return residentShape(context.plan, resolved);
}

export function opaqueExpression(context, id, frame) {
  forgetCallerEffects(context.memory);
  return callerOutcome(callerSummary(context, id, frame));
}

export function flowKeys(context, projection, key) {
  return length(projection.keys) > 0 ? projection.keys : resolvedMemberKeys(context.plan, key);
}

export function liveBinding(context, id, node, frame) {
  const owner = lexicalShapeFrame(context.frames, frame, node.owner);
  return callerBinding(context.memory, owner.index, id);
}

export function selectedArm(plan, node, shape) {
  const truth = shapePredicate(plan, shape, node.target === "??" ? "is-null" : "truth");
  if (truth < 0) { return -1; }
  if (node.tag === "choice") { return truth === 1 ? 1 : 2; }
  const choosesRight = node.target === "||" ? truth === 0 : truth === 1;
  return choosesRight ? 1 : 0;
}
