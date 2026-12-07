import { writeField, writeDynamicIndex } from "./emit-object.js";
import { writeStatic } from "./emit-module-state.js";
import { convertValue } from "./emit-union.js";

export function emitAssignment(target, value, { bindingName, emitExpression }) {
  const { actual, expected } = target.assignmentConversion;
  if (target.kind === "member") {
    const object = emitExpression(target.object, false);
    const { member } = target;
    return member.dynamicFields
      ? writeDynamicIndex(object, emitExpression(member.subscript, false), member, value, actual)
      : writeField(object, member, convertValue(value, actual, expected));
  }
  const converted = convertValue(value, actual, expected);
  const { binding } = target;
  const name = bindingName(target);
  if (binding.staticName) return writeStatic(binding, converted);
  if (binding.cell) return `{ let value = ${converted}; *${name}.borrow_mut() = value; }`;
  return `${name} = ${converted};`;
}
