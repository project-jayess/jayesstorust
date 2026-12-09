import { readField, readStoredField } from "./emit-object.js";
import { stringLiteral } from "./value-types.js";
import { publicFieldSlots } from "../ast/class-field-slots.js";

export function emitStringPairs(type) {
  if (type.kind === "dictionary") return "let pairs = input.borrow();";
  const fields = publicFieldSlots(type).map(({ name, keyIndex, index, type: fieldType }) => {
    const key = keyIndex === undefined ? stringLiteral(name) : `${readStoredField("input", { index: keyIndex, type: "string" })}.unwrap()`;
    const field = { index, type: fieldType, slotType: fieldType };
    return type.sparse
      ? `${readStoredField("input", field)}.map(|value| (${key}, value))`
      : `Some((${key}, ${readField("input", field)}))`;
  });
  const pairs = fields.length ? `[${fields.join(", ")}].into_iter().flatten().collect()`
    : "std::collections::BTreeMap::new()";
  return `let pairs: std::collections::BTreeMap<std::rc::Rc<str>, std::rc::Rc<str>> = ${pairs};`;
}
