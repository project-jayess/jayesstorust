import { get, length, pop, push } from "jayess:array";
import { addShape, findShapeBinding, nodeFor, shapeIds, unionShape } from "./shape-plan.js";
import { awaitedShape, projectShape, residentShape } from "./shape-projection.js";
import { writeDiagnostic } from "./shape-write-diagnostic.js";
import { projectPredicate, shapePredicate } from "./shape-predicates.js";
import { waitSyncTarget } from "./shape-expression.js";
import { callerOutcome } from "./caller-outcome.js";
import { callerSummary, flowKeys, liveBinding, opaqueExpression, selectedArm } from "./caller-expression.js";
import { capturedTaskFrame, prepareCallerCall } from "./caller-invocation.js";
import { bindCallerValue, copyCallerMemory, forgetCallerEffects, mergeCallerMemory } from "./caller-memory.js";
import { readFlowMember, recordReference, writeFlowMember } from "./caller-members.js";
import { forgetPendingTasks, rememberTask, taskStatus } from "./caller-tasks.js";

function visitAlternatives(context, choices, inputs, mode) {
  const original = context.memory;
  const results = shapeIds();
  var mismatch = callerOutcome();
  var compatible = false;
  for (const choice of choices) {
    context.memory = copyCallerMemory(original);
    const result = dispatchValue(context, choice, inputs, mode);
    compatible = compatible || result.check < 0;
    if (result.check >= 0) { mismatch = result; }
    push(results, result.shape);
  }
  context.memory = original;
  forgetCallerEffects(original);
  return compatible ? callerOutcome(unionShape(context.plan, results)) : mismatch;
}

function consumeComposition(context, id, task) {
  const tracking = context.trackFields;
  const original = context.memory;
  const concurrent = task.target === "concurrent";
  if (concurrent) { context.trackFields = false; }
  var failure = callerOutcome();
  for (var index = 1; index < length(task.children); index = index + 1) {
    const child = get(task.children, index) ?? -1;
    if (concurrent) {
      context.memory = copyCallerMemory(original);
      forgetPendingTasks(context.memory.tasks, child);
    }
    const pending = taskStatus(context.memory.tasks, child) === "pending";
    const result = dispatchValue(context, child, shapeIds(), "consume");
    if (result.check >= 0) { failure = result; break; }
    if (result.control === "throw") {
      if (task.target === "cleanup") { failure = result; }
      if (task.target === "all" || task.target === "single") { failure = result; break; }
    }
    if (task.target === "all" && index + 1 < length(task.children)) {
      const operation = nodeFor(context.plan, child).target;
      if (!pending || (operation !== "resolved" && operation !== "value")) {
        forgetCallerEffects(context.memory);
        break;
      }
    }
  }
  context.trackFields = tracking;
  context.memory = original;
  if (concurrent || length(task.children) <= 1) { forgetCallerEffects(original); }
  return failure.control === "" ? callerOutcome(awaitedShape(context.plan, id)) : failure;
}

function consumeTask(context, id, task) {
  const status = taskStatus(context.memory.tasks, id);
  if (status === "consumed") { return callerOutcome(-1, "throw"); }
  if (task.target === "rejected" || task.target === "resolved" || task.target === "value") {
    rememberTask(context.memory.tasks, id, "consumed");
    return task.target === "rejected" ? callerOutcome(-1, "throw") : callerOutcome(awaitedShape(context.plan, id));
  }
  if (status === "") {
    forgetCallerEffects(context.memory);
    return callerOutcome(awaitedShape(context.plan, id));
  }
  rememberTask(context.memory.tasks, id, "consumed");
  const frame = capturedTaskFrame(context, task);
  return frame >= 0 ? enterCallerBody(context, task.target, frame) : consumeComposition(context, id, task);
}

function callTarget(context, target, inputs, receiver, lexical, mode) {
  if (target === waitSyncTarget) { return dispatchValue(context, get(inputs, 0) ?? -1, shapeIds(), "consume"); }
  const prepared = prepareCallerCall(context, target, inputs, receiver, lexical, mode === "cleanup");
  if (prepared.frame < 0) {
    if (nodeFor(context.plan, prepared.shape).tag === "task") {
      rememberTask(context.memory.tasks, prepared.shape, "pending");
    }
    return callerOutcome(prepared.shape);
  }
  const result = enterCallerBody(context, target, prepared.frame);
  if (mode === "cleanup" && result.control === "" && prepared.kind === "" && nodeFor(context.plan, result.shape).kind === "task") {
    return dispatchValue(context, result.shape, shapeIds(), "consume");
  }
  return result;
}

function dispatchValue(context, id, inputs, mode) {
  const callee = nodeFor(context.plan, id);
  if (callee.tag === "union") { return visitAlternatives(context, callee.children, inputs, mode); }
  if (mode === "consume") {
    if (callee.tag === "task-callback") {
      return dispatchValue(context, get(callee.children, 0) ?? -1, inputs, "cleanup");
    }
    if (callee.tag === "task") { return consumeTask(context, id, callee); }
  } else if (callee.tag === "callable") {
    return callTarget(context, callee.target, inputs, get(callee.children, 0) ?? -1, callee.index, mode);
  }
  forgetCallerEffects(context.memory);
  return callerOutcome();
}

function evaluateOperation(context, id, node, frame) {
  const inputs = shapeIds();
  var callee = -1;
  var index = 0;
  for (const child of node.children) {
    const value = evaluate(context, child, frame);
    if (value.control !== "") { return value; }
    if (node.tag === "invoke" && index === 0) {
      if (node.optional) {
        const missing = shapePredicate(context.plan, value.shape, "is-null");
        if (missing === 1) { return value; }
        if (missing < 0) { return opaqueExpression(context, id, frame); }
      }
      callee = value.shape;
    } else { push(inputs, value.shape); }
    index = index + 1;
  }
  if (node.tag === "literal") {
    const shape = node.kind === "record" ? recordReference(context, node, inputs)
      : addShape(context.plan, "literal", node.kind, "", inputs, node.keys);
    return callerOutcome(shape);
  }
  if (node.tag === "construct") {
    forgetCallerEffects(context.memory);
    return callerOutcome(addShape(context.plan, "reference", "record", node.target));
  }
  if (node.tag === "await") { return dispatchValue(context, get(inputs, 0) ?? -1, shapeIds(), "consume"); }
  if (node.tag === "invoke") { return dispatchValue(context, callee, inputs, "invoke"); }
  return callTarget(context, node.target, inputs, -1, -1, "invoke");
}

function readProjection(context, id, projection, frame) {
  const receiver = evaluate(context, get(projection.children, 0) ?? -1, frame);
  if (receiver.control !== "") { return receiver; }
  if (projection.optional) {
    const missing = shapePredicate(context.plan, receiver.shape, "is-null");
    if (missing === 1) { return receiver; }
    if (missing < 0) { return opaqueExpression(context, id, frame); }
  }
  const key = evaluate(context, get(projection.children, 1) ?? -1, frame);
  if (key.control !== "") { return key; }
  return callerOutcome(readFlowMember(context, receiver.shape, projection, flowKeys(context, projection, key.shape)));
}

function evaluate(context, id, frame) {
  if (id < 0) { return callerOutcome(); }
  if (context.steps <= 0) { return opaqueExpression(context, id, frame); }
  context.steps = context.steps - 1;
  const plan = context.plan;
  const node = nodeFor(plan, id);
  if ((node.tag === "stored" || node.tag === "mutable") && !node.invalidated && node.owner !== "") {
    const binding = liveBinding(context, id, node, frame);
    if (binding !== null) { return callerOutcome(binding.shape); }
  }
  if (node.tag === "opaque-effect") { return opaqueExpression(context, id, frame); }
  if (node.tag === "member" || node.tag === "super-member") { return readProjection(context, id, node, frame); }
  if (node.tag === "choice" || node.tag === "logical" ||
      node.tag === "is-null" || node.tag === "non-null" || node.tag === "not") {
    const left = evaluate(context, get(node.children, 0) ?? -1, frame);
    if (left.control !== "") { return left; }
    if (node.tag !== "choice" && node.tag !== "logical") {
      return callerOutcome(projectPredicate(plan, left.shape, node.tag));
    }
    const arm = selectedArm(plan, node, left.shape);
    if (arm < 0) { return opaqueExpression(context, id, frame); }
    return arm === 0 ? left : evaluate(context, get(node.children, arm) ?? -1, frame);
  }
  if (node.tag === "call" || node.tag === "invoke" || node.tag === "await" || node.tag === "literal" || node.tag === "construct") {
    return evaluateOperation(context, id, node, frame);
  }
  return callerOutcome(callerSummary(context, id, frame));
}

function checkWrite(context, index, frame) {
  const check = get(context.plan.assignments, index);
  if (check === null) { return callerOutcome(); }
  const projection = nodeFor(context.plan, check.target);
  const receiver = evaluate(context, get(projection.children, 0) ?? -1, frame);
  if (receiver.control !== "") { return receiver; }
  const key = evaluate(context, get(projection.children, 1) ?? -1, frame);
  if (key.control !== "") { return key; }
  const incoming = evaluate(context, check.incoming, frame);
  if (incoming.control !== "") { return incoming; }
  const keys = flowKeys(context, projection, key.shape);
  const target = projectShape(context.plan, context.layouts, receiver.shape, projection, keys);
  const message = writeDiagnostic(context.plan, target, incoming.shape);
  if (message !== "") { return callerOutcome(-1, "diagnostic", index, message); }
  writeFlowMember(context, receiver.shape, projection, keys, residentShape(context.plan, incoming.shape));
  return callerOutcome();
}

function checkBranch(context, step, frame) {
  const condition = evaluate(context, step.id, frame);
  if (condition.control !== "") { return condition; }
  const truth = shapePredicate(context.plan, condition.shape, "truth");
  if (truth >= 0) { return checkBodyBlock(context, truth === 1 ? step.yes : step.no, frame); }
  const original = context.memory;
  const left = copyCallerMemory(original);
  context.memory = left;
  const yes = checkBodyBlock(context, step.yes, frame);
  const right = copyCallerMemory(original);
  context.memory = right;
  const no = checkBodyBlock(context, step.no, frame);
  context.memory = original;
  if (yes.check >= 0 && no.check >= 0) { return yes; }
  if (yes.control !== "" || no.control !== "") { return callerOutcome(-1, "opaque"); }
  mergeCallerMemory(original, left, right);
  return callerOutcome();
}

function checkBodyStep(context, step, frame) {
  if (step.kind === "opaque") { return callerOutcome(-1, "opaque"); }
  if (step.kind === "forget") {
    forgetCallerEffects(context.memory);
    return callerOutcome();
  }
  if (step.kind === "if") { return checkBranch(context, step, frame); }
  if (step.kind === "write") { return checkWrite(context, step.id, frame); }
  if (step.kind === "bind") {
    const binding = nodeFor(context.plan, step.id);
    const value = evaluate(context, get(binding.children, 0) ?? -1, frame);
    if (value.control === "" && !binding.invalidated) {
      bindCallerValue(context.memory, frame, step.id, residentShape(context.plan, value.shape));
    }
    return value;
  }
  const result = evaluate(context, step.id, frame);
  if (result.control === "" && (step.kind === "return" || step.kind === "throw")) {
    return callerOutcome(result.shape, step.kind);
  }
  return result;
}

function checkBodyBlock(context, block, frame) {
  const steps = get(context.plan.bodyBlocks, block);
  if (steps === null) { return callerOutcome(); }
  for (const step of steps) {
    if (context.steps <= 0) { return callerOutcome(-1, "opaque"); }
    context.steps = context.steps - 1;
    const result = checkBodyStep(context, step, frame);
    if (result.control !== "") { return result; }
  }
  return callerOutcome();
}

export function enterCallerBody(context, target, frame) {
  const binding = findShapeBinding(context.plan, target);
  if (get(context.frames, frame) === null || binding.target === "" || binding.block < 0 || context.remaining <= 0) {
    return opaqueExpression(context, binding.result, frame);
  }
  for (const active of context.active) {
    if (active === target) {
      forgetCallerEffects(context.memory);
      return callerOutcome();
    }
  }
  push(context.active, target);
  context.remaining = context.remaining - 1;
  const result = checkBodyBlock(context, binding.block, frame);
  pop(context.active);
  if (result.control === "opaque") { return opaqueExpression(context, binding.result, frame); }
  if (result.control === "return") { return callerOutcome(result.shape); }
  return result.control === "" ? callerOutcome(addShape(context.plan, "value", "null")) : result;
}
