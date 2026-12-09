import { requireType } from "../semantic/check-expression.js";
import { fixedAssignmentSlots } from "../semantic/fixed-assignment-slots.js";
import { canAssign, containsClosure, valueAlternatives } from "../semantic/value-types.js";
import { typedIntrinsic } from "./typed-intrinsic.js";
import { hasRuntimeFields, publicFieldSlots } from "../ast/class-field-slots.js";

function objects(type, node, fail) {
  const alternatives = valueAlternatives(type);
  if (!alternatives.every((item) => item?.kind === "record" || item?.kind === "dictionary")) {
    fail(node, "object.assign requires fixed or mutable objects");
  }
  return alternatives;
}

function checkCopy(target, source, node, fail) {
  if (target.kind === "dictionary") {
    const fields = source.kind === "dictionary" ? [source.element] : publicFieldSlots(source).map(({ type }) => type);
    for (const type of fields) {
      if (!canAssign(type, target.element)) requireType(type, target.element, node, "object.assign fields", fail);
    }
    return;
  }
  if (source.kind !== "record") fail(node, "object.assign requires a fixed source for a fixed target");
  if (hasRuntimeFields(source) || hasRuntimeFields(target)) {
    fail(node, "object.assign with runtime class fields requires a mutable object target");
  }
  for (const { key, sourceType, target: slot } of fixedAssignmentSlots(target, source)) {
    if (!slot) fail(node, `object.assign cannot add field '${key}' to a fixed object`);
    if (containsClosure(slot.type)) fail(node, "object.assign cannot write a fixed field that can hold a closure");
    if (!canAssign(sourceType, slot.type)) requireType(sourceType, slot.type, node, `Writes to field '${key}' in object.assign`, fail);
  }
}

export const objectAssign = typedIntrinsic("object.assign", 2, ([target, source], [destination, input], fail) => {
  const sources = objects(source, input, fail);
  for (const to of objects(target, destination, fail)) {
    for (const from of sources) checkCopy(to, from, input, fail);
  }
  return target;
});
