import { readStoredField } from "./emit-object.js";
import { quotedString } from "./value-types.js";
import { publicFieldSlots } from "../ast/class-field-slots.js";

export function emitJsonAggregate(type, value, depth, emitValue) {
  const prefix = `prefix(${depth + 1}, &mut first, &mut output);`;
  const close = (delimiter) => `close('${delimiter}', ${depth}, first, &mut output);`;
  if (type.kind === "array") {
    return `output.push('['); let mut first = true;
      ${type.fields.map(([, field], index) =>
        `${prefix} ${emitValue(field, readStoredField(value, { index, type: field }))}`).join(" ")}
      ${close("]")}`;
  }
  if (type.kind === "record") {
    const fields = publicFieldSlots(type).map(({ name, keyIndex, type: field, index }) => {
      const stored = readStoredField(value, { index, type: field });
      const key = keyIndex === undefined ? quotedString(name)
        : `${readStoredField(value, { index: keyIndex, type: "string" })}.as_deref().unwrap()`;
      const write = `key_prefix(${key}, ${depth + 1}, &mut first, &mut output); ${emitValue(field, "field")}`;
      return type.sparse ? `if let Some(field) = ${stored} { ${write} }` : `{ let field = ${stored}; ${write} }`;
    });
    return `output.push('{'); let mut first = true; ${fields.join(" ")} ${close("}")}`;
  }
  if (type.kind === "dictionary") {
    return `output.push('{'); let mut first = true;
      for (key, item) in ${value}.borrow().iter() {
        key_prefix(key, ${depth + 1}, &mut first, &mut output);
        ${emitValue(type.element, "(*item).clone()")}
      }
      ${close("}")}`;
  }
  const source = type.kind === "vector" ? `${value}.borrow()` : value;
  return `output.push('['); let mut first = true;
    for item in ${source}.iter() {
      ${prefix}
      ${emitValue(type.element, "(*item).clone()")}
    }
    ${close("]")}`;
}
