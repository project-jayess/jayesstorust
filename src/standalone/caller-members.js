import { get, length, mutable, push } from "jayess:array";
import { addShape, nodeFor, shapeIds } from "./shape-plan.js";
import { classMemberSlot } from "./class-layout.js";
import { projectShape } from "./shape-projection.js";
import { resolvedUnion } from "./recursive-shapes.js";
import { callerField, forgetCallerFields, writeCallerField } from "./caller-memory.js";

export function recordReference(context, node, children) {
  const reference = addShape(context.plan, "reference", "record", "", shapeIds(), node.keys);
  if (!context.trackFields) { return reference; }
  var index = 0;
  for (const field of node.keys) {
    writeCallerField(context.memory, reference, field, "", get(children, index) ?? -1);
    index = index + 1;
  }
  return reference;
}

export function readFlowMember(context, receiver, projection, keys) {
  const plan = context.plan;
  const node = nodeFor(plan, receiver);
  if (node.tag === "union") {
    const shapes = shapeIds();
    for (const candidate of node.children) { push(shapes, readFlowMember(context, candidate, projection, keys)); }
    return resolvedUnion(plan, shapes);
  }
  if (!context.trackFields || node.tag !== "reference" || length(keys) === 0 || projection.tag === "super-member") {
    return projectShape(plan, context.layouts, receiver, projection, keys);
  }
  const shapes = shapeIds();
  for (const key of keys) {
    const contents = callerField(context.memory, receiver, key, projection.owner);
    push(shapes, contents >= 0 ? contents : projectShape(plan, context.layouts, receiver, projection, mutable([key])));
  }
  return resolvedUnion(plan, shapes);
}

export function writeFlowMember(context, receiver, projection, keys, value) {
  if (!context.trackFields) { return; }
  const node = nodeFor(context.plan, receiver);
  if (node.tag !== "reference" || length(keys) !== 1) {
    forgetCallerFields(context.memory, node.tag === "reference" ? receiver : -1);
    return;
  }
  const key = get(keys, 0) ?? "";
  if (node.target !== "") {
    const slot = classMemberSlot(context.layouts, node.target, false, projection.owner, key);
    if (!slot.certain || slot.kind !== "field") {
      forgetCallerFields(context.memory, receiver);
      return;
    }
  }
  writeCallerField(context.memory, receiver, key, projection.owner, value);
}
