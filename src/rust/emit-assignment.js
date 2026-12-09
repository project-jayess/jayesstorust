import { writeField, writeDynamicIndex } from "./emit-object.js";
import { writeStatic } from "./emit-module-state.js";
import { convertValue } from "./emit-union.js";
import { writeRestIndex } from "./emit-rest-array.js";
import { requireClassKey } from "./emit-class-key.js";
import { emitMemberKey } from "./emit-member-key.js";
import { emitRuntimeClassWrite } from "./emit-runtime-class-values.js";

export function emitAssignment(target, value, { bindingName, emitExpression }) {
  const { actual, expected } = target.assignmentConversion;
  if (target.runtimeClassValue) return emitRuntimeClassWrite(target, value, emitExpression);
  if (target.staticBinding) {
    const converted = convertValue(value, actual, expected);
    if (!target.classKey) return writeStatic(target.staticBinding, converted);
    const write = writeStatic(target.staticBinding, "assigned");
    return `{ let assigned = ${converted}; ${requireClassKey(target.classKey, write)} }`;
  }
  if (target.kind === "member") {
    const object = emitExpression(target.object, false);
    const { member } = target;
    if (member.restIndex) {
      return writeRestIndex(object, emitExpression(member.subscript, false), convertValue(value, actual, expected));
    }
    return member.dynamicFields
      ? writeDynamicIndex(object, emitMemberKey(member, emitExpression), member, value, actual)
      : writeField(object, member, convertValue(value, actual, expected));
  }
  const converted = convertValue(value, actual, expected);
  const { binding } = target;
  const name = bindingName(target);
  if (binding.staticName) return writeStatic(binding, converted);
  if (binding.cell) return `{ let value = ${converted}; *${name}.borrow_mut() = value; }`;
  return `${name} = ${converted};`;
}
