import { get, length, mutable, pop, push } from "jayess:array";
import { addShape, findShapeBinding, nodeFor, shapeIds } from "./shape-plan.js";
import { awaitedShape, projectShape, residentShape } from "./shape-projection.js";
import { bindShapeFrame, lexicalShapeFrame, shapeFrames } from "./shape-frames.js";
import { unknownTextChoices } from "./text-choices.js";
import { callShapeSignature } from "./shape-signature.js";
import { callShapeSummary, extendCallShape, noShapeResult, recursiveShapes, resolvedUnion } from "./recursive-shapes.js";
import { resolvedMemberKeys } from "./shape-member-keys.js";
import { projectPredicate, shapePredicate } from "./shape-predicates.js";
import { waitSyncTarget } from "./shape-expression.js";
import { residentInputs, taskOperation, taskOperationShape } from "./task-shapes.js";

function resolveChildren(context, children, frame, skip = 0) {
  const resolved = shapeIds();
  var index = 0;
  for (const child of children) {
    if (index >= skip) { push(resolved, resolve(context, child, frame)); }
    index = index + 1;
  }
  return resolved;
}

function defaultShape(context, argument, fallback, frame) {
  const plan = context.plan;
  const node = nodeFor(plan, argument);
  if (node.kind === "null") { return resolve(context, fallback, frame); }
  if (node.tag !== "union") { return argument; }
  const children = shapeIds();
  for (const child of node.children) { push(children, defaultShape(context, child, fallback, frame)); }
  return resolvedUnion(plan, children);
}

function resolveParameter(context, node, frame) {
  const owner = lexicalShapeFrame(context.frames, frame, node.target);
  if (node.invalidated || owner.target === "") { return -1; }
  const argument = get(owner.inputs, node.index) ?? addShape(context.plan, "value", "null");
  const fallback = get(node.children, 0);
  return fallback === null ? argument : defaultShape(context, argument, fallback, owner.index);
}

function wrapCallShape(plan, binding, result, frame) {
  if (binding.kind === "task") { return addShape(plan, "task", binding.kind, binding.target, mutable([result]),
    unknownTextChoices, "", frame); }
  if (binding.kind === "iterator" || binding.kind === "asyncIterator") {
    return addShape(plan, "cursor", binding.kind, "", mutable([result]));
  }
  return result;
}

function resolveCall(context, target, inputs, receiver, lexical) {
  const plan = context.plan;
  const binding = findShapeBinding(plan, target);
  if (binding.target === "") { return -1; }
  const signature = lexical < 0 ? callShapeSignature(plan, target, inputs, receiver) : "";
  const summary = callShapeSummary(context.calls, signature);
  if (summary.active) {
    summary.recursive = true;
    return wrapCallShape(plan, binding, summary.result, -1);
  }
  summary.active = true;
  const frame = bindShapeFrame(context.frames, target, inputs, receiver, lexical);
  const result = resolve(context, binding.result, frame);
  summary.active = false;
  if (!summary.recursive) { return wrapCallShape(plan, binding, result, frame); }
  if (extendCallShape(plan, summary, result)) { context.changed = true; }
  return wrapCallShape(plan, binding, summary.result, frame);
}

function resolveCallableTarget(context, target, inputs, receiver, lexical) {
  const plan = context.plan;
  for (const input of inputs) {
    if (input === noShapeResult) { return noShapeResult; }
  }
  if (target === waitSyncTarget) { return awaitedShape(plan, get(inputs, 0) ?? -1); }
  const operation = taskOperation(target);
  if (operation !== "") { return taskOperationShape(plan, operation, inputs); }
  return resolveCall(context, target, residentInputs(plan, inputs), receiver, lexical);
}

function invokeShape(context, id, inputs, optional) {
  if (id === noShapeResult) { return id; }
  const plan = context.plan;
  const callable = nodeFor(plan, id);
  if (callable.tag === "union") {
    const alternatives = shapeIds();
    for (const child of callable.children) { push(alternatives, invokeShape(context, child, inputs, optional)); }
    return resolvedUnion(plan, alternatives);
  }
  if (callable.kind === "null" && optional) { return id; }
  if (callable.tag !== "callable") { return -1; }
  return resolveCallableTarget(context, callable.target, inputs, get(callable.children, 0) ?? -1, callable.index);
}

function resolveNode(context, node, frame) {
  const plan = context.plan;
  if (node.tag === "parameter") { return resolveParameter(context, node, frame); }
  if (node.tag === "receiver") { return lexicalShapeFrame(context.frames, frame, node.target).receiver; }
  if (node.tag === "closure") {
    return addShape(plan, "callable", "function", node.target, node.children, unknownTextChoices, "", frame);
  }
  if (node.tag === "call") {
    return resolveCallableTarget(context, node.target, resolveChildren(context, node.children, frame), -1, -1);
  }
  if (node.tag === "invoke") {
    const callable = resolve(context, get(node.children, 0) ?? -1, frame);
    return invokeShape(context, callable, resolveChildren(context, node.children, frame, 1), node.optional);
  }
  if (node.tag === "global") {
    return resolve(context, findShapeBinding(plan, node.target).result, -1);
  }
  if (node.tag === "union") { return resolvedUnion(plan, resolveChildren(context, node.children, frame)); }
  if (node.tag === "choice") {
    if (context.followGuards) {
      const truth = shapePredicate(plan, resolve(context, get(node.children, 0) ?? -1, frame), "truth");
      if (truth >= 0) { return resolve(context, get(node.children, truth === 1 ? 1 : 2) ?? -1, frame); }
    }
    return resolvedUnion(plan, resolveChildren(context, node.children, frame, 1));
  }
  if (node.tag === "literal") {
    const children = resolveChildren(context, node.children, frame);
    for (const child of children) {
      if (child === noShapeResult) { return noShapeResult; }
    }
    return addShape(plan, "literal", node.kind, "", children, node.keys);
  }
  if (node.tag === "logical" && node.target === "??") {
    const primary = resolve(context, get(node.children, 0) ?? -1, frame);
    return defaultShape(context, primary, get(node.children, 1) ?? -1, frame);
  }
  if (node.tag === "logical") { return resolvedUnion(plan, resolveChildren(context, node.children, frame)); }
  if (node.tag === "construct") { return addShape(plan, "value", node.kind, node.target); }
  if (node.invalidated) { return -1; }
  const base = resolve(context, get(node.children, 0) ?? -1, frame);
  if (node.tag === "opaque-effect") { return base; }
  if (node.tag === "stored" || node.tag === "mutable") { return residentShape(plan, base); }
  if (node.tag === "await") { return awaitedShape(plan, base); }
  if (node.tag === "not" || node.tag === "is-null" || node.tag === "non-null") {
    return base === noShapeResult ? base : projectPredicate(plan, base, node.tag);
  }
  const selector = get(node.children, 1);
  const keys = selector === null || length(node.keys) > 0 ? node.keys
    : resolvedMemberKeys(plan, resolve(context, selector, frame));
  return projectShape(plan, context.layouts, base, node, keys);
}

function resolve(context, id, frame) {
  if (id === noShapeResult) { return id; }
  const node = nodeFor(context.plan, id);
  if (node.tag === "") { return -1; }
  if (node.tag === "value" || node.tag === "callable" || node.tag === "reference" || node.tag === "record-layout" ||
      node.tag === "snapshot" || node.tag === "task" || node.tag === "cursor") { return id; }
  if (context.remaining <= 0 || context.depth >= context.maxDepth) { return -1; }
  context.remaining = context.remaining - 1;
  context.depth = context.depth + 1;
  const result = resolveNode(context, node, frame);
  context.depth = context.depth - 1;
  return result;
}

export function resolveShape(plan, layouts, id) {
  return resolveShapeFrom(plan, layouts, id, shapeFrames(), -1);
}

export function resolveShapeFrom(plan, layouts, id, frames, frame, followGuards = false, maxDepth = 48) {
  const context = { plan, layouts, frames, followGuards, maxDepth, calls: recursiveShapes(), depth: 0, remaining: 512, changed: false };
  const mark = length(frames);
  for (var pass = 0; pass < 8; pass = pass + 1) {
    while (length(frames) > mark) { pop(frames); }
    context.remaining = 512;
    context.changed = false;
    const result = resolve(context, id, frame);
    if (!context.changed) { return result === noShapeResult ? -1 : result; }
  }
  return -1;
}
