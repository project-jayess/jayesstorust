import { checkExpression, requireType } from "./check-expression.js";
import { canAssign, containsClosure, joinTypes, valueAlternatives } from "./value-types.js";

export function checkAssignedValue(target, actual, value, { type, subject, fields }, fail) {
  if (fields) {
    const alternatives = valueAlternatives(actual);
    const possible = fields.filter((field) => alternatives.some((option) => canAssign(option, field.slotType)));
    if (!possible.length) requireType(actual, type, value, subject, fail);
    if (possible.every((field) => containsClosure(field.slotType))) {
      fail(target, "Assigning a field that can hold a closure may create an ownership cycle");
    }
    target.assignmentConversion = { actual };
    return;
  }
  if (!canAssign(actual, type)) requireType(actual, type, value, subject, fail);
  target.assignmentConversion = { actual, expected: type };
}

export function checkAssignmentTarget(target, context) {
  const { fail } = context;
  if (target.kind === "identifier") {
    const binding = context.read(target);
    if (binding.imported) fail(target, `Cannot assign to import '${target.name}'`);
    if (!binding.mutable) fail(target, `Cannot assign to const '${target.name}'`);
    binding.reassigned = true;
    return { type: binding.type, subject: "Assignments to this binding" };
  }

  const saved = target.savedReceiver;
  if (saved && !saved.selection.dynamic) target.object = saved.source;
  checkExpression(target, { ...context, memberRefinement: undefined, writtenMember: target });
  if (target.runtimeClassValue) {
    const fields = target.runtimeClassValue.matches.map(({ type }) => ({ slotType: type }));
    return { type: joinTypes(fields.map(({ slotType }) => slotType)), fields, subject: "Assignments to this class field" };
  }
  if (target.staticBinding) {
    if (!target.staticBinding.classStaticField) fail(target, "Cannot assign a namespace import");
    return { type: target.staticBinding.type, subject: "Assignments to this static field" };
  }
  if (target.memberAlternatives) fail(target, "Assigning a field requires a single fixed aggregate layout");
  const { member } = target;
  if (member.restIndex) return { type: member.restIndex.element, subject: "Assignments to this rest array" };
  if (member.index < 0) fail(target, member.subscript.kind === "string"
    ? "Assigning a new object field is unsupported" : "Assigning beyond the fixed array length is unsupported");
  if (member.dynamicFields?.length === 0) fail(target, "There is no existing slot to assign in this aggregate");
  const fields = member.dynamicFields;
  const type = fields ? joinTypes(fields.map((field) => field.slotType)) : member.slotType;
  if (fields) return { type, fields, subject: "Assignments to this field" };
  if (containsClosure(type)) fail(target, "Assigning a field that can hold a closure may create an ownership cycle");
  return { type, subject: "Assignments to this field" };
}
