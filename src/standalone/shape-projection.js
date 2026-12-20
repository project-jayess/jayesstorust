import { get, length, push } from "jayess:array";
import { projectClassMember } from "./shape-class-members.js";
import { addShape, nodeFor, recordLayoutShape, shapeIds, unionShape } from "./shape-plan.js";
import { noShapeResult, resolvedUnion } from "./recursive-shapes.js";

export function residentShape(plan, id) {
  const node = nodeFor(plan, id);
  if (node.tag === "literal") {
    return node.kind === "record" ? recordLayoutShape(plan, node.keys) : addShape(plan, "value", node.kind);
  }
  if (node.tag !== "union") { return id; }
  const children = shapeIds();
  for (const child of node.children) { push(children, residentShape(plan, child)); }
  return unionShape(plan, children);
}

function projectLiteral(plan, node, keys) {
  const values = shapeIds();
  for (const key of keys) {
    var index = 0;
    var field = -1;
    for (const name of node.keys) {
      if (name === key) { field = get(node.children, index) ?? -1; break; }
      index = index + 1;
    }
    push(values, field);
  }
  return unionShape(plan, values);
}

function projectRecordWrite(plan, fields, keys) {
  const choices = shapeIds();
  for (const key of keys) {
    var present = false;
    for (const field of fields) {
      if (field === key) { present = true; break; }
    }
    push(choices, present ? -1 : addShape(plan, "missing-field", "", key));
  }
  return unionShape(plan, choices);
}

export function awaitedShape(plan, id) {
  const node = nodeFor(plan, id);
  if (node.tag === "task") { return get(node.children, 0) ?? -1; }
  if (node.tag !== "union") { return id === noShapeResult ? id : -1; }
  const children = shapeIds();
  for (const child of node.children) { push(children, awaitedShape(plan, child)); }
  return resolvedUnion(plan, children);
}

export function projectShape(plan, layouts, id, projection, keys) {
  if (id === noShapeResult) { return id; }
  const node = nodeFor(plan, id);
  if (node.tag === "union") {
    const children = shapeIds();
    for (const child of node.children) {
      const projected = projectShape(plan, layouts, child, projection, keys);
      push(children, projected);
    }
    return resolvedUnion(plan, children);
  }
  if (projection.tag === "delegate") {
    return node.tag === "cursor" ? residentShape(plan, get(node.children, 0) ?? -1) : -1;
  }
  if (projection.tag !== "member" && projection.tag !== "field-write" && projection.tag !== "super-member") { return -1; }
  if (node.kind === "null") { return projection.optional ? id : noShapeResult; }
  if (length(keys) === 0) { return -1; }
  if ((node.tag === "literal" || node.tag === "record-layout" || (node.tag === "reference" && node.target === "")) && node.kind === "record" &&
    projection.tag === "field-write") { return projectRecordWrite(plan, node.keys, keys); }
  if (node.tag === "literal" && projection.tag === "member" && node.kind === "record") {
    return projectLiteral(plan, node, keys);
  }
  return projectClassMember(plan, layouts, id, node, projection, keys);
}
