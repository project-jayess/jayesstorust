import { fixedAssignmentSlots } from "../semantic/fixed-assignment-slots.js";
import { isUnionType } from "../semantic/value-types.js";
import { emitThrow } from "./emit-exceptions.js";
import { emitObjectSnapshot } from "./emit-object-enumeration.js";
import { convertValue, matchUnion } from "./emit-union.js";
import { rustType, quotedString } from "./value-types.js";

function copyToFixed(target, source, targetType, sourceType) {
  const slots = fixedAssignmentSlots(targetType, sourceType);
  if (!slots.length) return "{}";
  const reads = slots.map(({ sourceIndex, sourceType: actual, target: destination }) => {
    const field = `fields.${sourceIndex}.clone()`;
    const read = sourceType.sparse ? `${field}.map(|value| ${convertValue("value", actual, destination.type)})`
      : convertValue(field, actual, destination.type);
    return `${read},`;
  });
  const validate = targetType.sparse ? slots.map(({ key, target }, index) => {
    const present = sourceType.sparse ? `updates.${index}.is_some() && ` : "";
    const error = emitThrow(quotedString(`object.assign requires a present target field '${key}'`));
    return `if ${present}fields.${target.index}.is_none() { ${error} }`;
  }).join(" ") : "";
  const writes = slots.map(({ target }, index) => {
    const field = `fields.${target.index}`;
    const slot = targetType.sparse ? `*${field}.as_mut().unwrap()` : field;
    return sourceType.sparse ? `if let Some(value) = updates.${index} { ${slot} = value; }`
      : `${slot} = updates.${index};`;
  });
  return `{
    let updates = { let fields = ${source}.borrow(); (${reads.join(" ")}) };
    let mut fields = ${target}.borrow_mut();
    ${validate}
    ${writes.join(" ")}
  }`;
}

function copyToDictionary(target, source, targetType, sourceType) {
  const element = targetType.element;
  const row = `(${rustType("string")}, ${rustType(element)})`;
  const updates = emitObjectSnapshot(source, sourceType, row,
    (key, value, type) => `(${key}, ${convertValue(value, type, element)})`);
  return `{ let updates = ${updates}; ${target}.borrow_mut().extend(updates); }`;
}

export function emitObjectAssign([target, source], [targetType, sourceType]) {
  const assign = (destination, to) => {
    const copy = (input, from) => to.kind === "dictionary"
      ? copyToDictionary(destination, input, to, from)
      : copyToFixed(destination, input, to, from);
    return isUnionType(sourceType) ? matchUnion("source", sourceType, "input", copy) : copy("source", sourceType);
  };
  const update = isUnionType(targetType) ? matchUnion("target.clone()", targetType, "destination", assign)
    : assign("target", targetType);
  return `{ let target = ${target}; let source = ${source}; ${update}; target }`;
}
