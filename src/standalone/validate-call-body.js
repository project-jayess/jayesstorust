import { get, length, mutable, pop, push } from "jayess:array";
import { findShapeBinding, nodeFor, shapeIds } from "./shape-plan.js";
import { resolveShapeFrom } from "./resolve-shape.js";
import { bindShapeFrame, shapeFrames } from "./shape-frames.js";
import { writeDiagnostic } from "./shape-write-diagnostic.js";
import { failAt } from "./diagnostic.js";
import { residentShape } from "./shape-projection.js";
import { shapePredicate } from "./shape-predicates.js";
import { waitSyncTarget } from "./shape-expression.js";

const valid = { check: -1, message: "", continues: true };
const stopped = { check: -1, message: "", continues: false };

function shapeAt(context, id, frame) {
  return resolveShapeFrom(context.plan, context.layouts, id, context.frames, frame, true);
}

function checkWrite(context, index, frame) {
  const check = get(context.plan.assignments, index);
  if (check === null) { return valid; }
  const target = shapeAt(context, check.target, frame);
  const incoming = shapeAt(context, check.incoming, frame);
  const message = writeDiagnostic(context.plan, target, incoming);
  return message === "" ? valid : { check: index, message, continues: false };
}

function checkCallable(context, id, inputs, consumed) {
  const callee = nodeFor(context.plan, id);
  if (callee.tag === "union") {
    var mismatch = valid;
    for (const child of callee.children) {
      const issue = checkCallable(context, child, inputs, consumed);
      if (issue.message === "") { return valid; }
      if (mismatch.message === "") { mismatch = issue; }
    }
    return mismatch;
  }
  if (consumed) {
    if (callee.tag !== "task" || callee.index < 0) { return valid; }
    const captured = get(context.frames, callee.index);
    if (captured === null || captured.target !== callee.target) { return valid; }
    return enterBody(context, captured.target, captured.inputs, captured.receiver, captured.parent, true);
  }
  if (callee.tag !== "callable") { return valid; }
  if (callee.target === waitSyncTarget) {
    return checkCallable(context, get(inputs, 0) ?? -1, shapeIds(), true);
  }
  return enterBody(context, callee.target, inputs, get(callee.children, 0) ?? -1, callee.index, false);
}

function checkCall(context, id, frame) {
  const call = nodeFor(context.plan, id);
  if (call.tag === "choice") {
    const test = get(call.children, 0) ?? -1;
    const evaluated = checkCall(context, test, frame);
    if (evaluated.message !== "") { return evaluated; }
    const truth = shapePredicate(context.plan, shapeAt(context, test, frame), "truth");
    return truth < 0 ? valid : checkCall(context, get(call.children, truth === 1 ? 1 : 2) ?? -1, frame);
  }
  if (call.tag === "await") {
    const source = get(call.children, 0) ?? -1;
    const setup = checkCall(context, source, frame);
    if (setup.message !== "") { return setup; }
    return checkCallable(context, shapeAt(context, source, frame), shapeIds(), true);
  }
  if (call.tag !== "call" && call.tag !== "invoke") { return valid; }
  const indirect = call.tag === "invoke";
  const inputs = shapeIds();
  var index = 0;
  for (const child of call.children) {
    if (!indirect || index > 0) {
      if (!call.optional) {
        const setup = checkCall(context, child, frame);
        if (setup.message !== "") { return setup; }
      }
      push(inputs, residentShape(context.plan, shapeAt(context, child, frame)));
    }
    index = index + 1;
  }
  if (!indirect) { return enterBody(context, call.target, inputs, -1, -1, false); }
  return checkCallable(context, shapeAt(context, get(call.children, 0) ?? -1, frame), inputs, false);
}

function checkBodyBlock(context, block, frame) {
  const steps = get(context.plan.bodyBlocks, block);
  if (steps === null) { return valid; }
  for (const step of steps) {
    if (step.kind === "exit" || step.kind === "opaque") { return stopped; }
    var issue = valid;
    if (step.kind === "if") {
      const truth = shapePredicate(context.plan, shapeAt(context, step.id, frame), "truth");
      if (truth >= 0) {
        issue = checkBodyBlock(context, truth === 1 ? step.yes : step.no, frame);
      } else {
        const yes = checkBodyBlock(context, step.yes, frame);
        const no = checkBodyBlock(context, step.no, frame);
        if (yes.message !== "" && no.message !== "") { return yes; }
        if (!yes.continues || !no.continues) { return stopped; }
      }
    } else if (step.kind === "write") {
      issue = checkWrite(context, step.id, frame);
    } else {
      issue = checkCall(context, step.id, frame);
    }
    if (!issue.continues) { return issue; }
  }
  return valid;
}

function enterBody(context, owner, inputs, receiver, lexical, consumed) {
  const binding = findShapeBinding(context.plan, owner);
  const runs = binding.kind === "" || (consumed && binding.kind === "task");
  if (binding.target === "" || !runs || context.remaining <= 0) { return valid; }
  for (const target of context.active) {
    if (target === owner) { return valid; }
  }
  push(context.active, owner);
  context.remaining = context.remaining - 1;
  const frame = bindShapeFrame(context.frames, owner, inputs, receiver, lexical);
  const result = checkBodyBlock(context, binding.block, frame);
  pop(context.active);
  return result.message === "" ? valid : result;
}

export function validateCallBodies(plan, layouts, entry) {
  if (entry === "" || length(plan.assignments) === 0) { return; }
  const active = mutable([""]);
  pop(active);
  const context = { plan, layouts, frames: shapeFrames(), active, remaining: 256 };
  const issue = enterBody(context, entry, shapeIds(), -1, -1, false);
  const check = get(plan.assignments, issue.check < 0 ? length(plan.assignments) : issue.check);
  if (check !== null) { failAt(check.filename, check.line, check.column, issue.message); }
}
