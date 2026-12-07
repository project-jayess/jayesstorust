import { emitAggregate, readStoredField } from "./emit-object.js";
import { convertValue } from "./emit-union.js";
import { quotedString, rustType } from "./value-types.js";

const fieldName = (index) => `_jayess_field_${index}`;

export function emitRecordConstruction(literal, emit) {
  const { steps, indices } = literal.layout;
  const { fields, sparse } = literal.type;
  const declarations = fields.map(([, type], index) => `let mut ${fieldName(index)} = None::<${rustType(type)}>;`);
  const entries = literal.entries.map((entry, index) => {
    const { writes, selectKey } = steps[index];
    const key = entry.key?.subscript;
    const select = key ? `let _jayess_key = ${emit(key, false)};` : "";
    const value = `let _jayess_value = ${emit(entry.value, false)};`;
    const updates = writes.map(({ key, type, slot, optional }) => {
      const target = indices.get(key);
      const item = slot === undefined ? "_jayess_value" : readStoredField("_jayess_value", { index: slot, type });
      const set = (value) => `${fieldName(target)} = Some(${convertValue(value, type, fields[target][1])});`;
      if (optional) return `if let Some(present) = ${item} { ${set("present")} }`;
      return selectKey ? `${quotedString(key)} => { ${set(item)} },` : set(item);
    }).join(" ");
    const assign = selectKey && updates ? `match _jayess_key.as_ref() { ${updates} _ => {}, }` : updates;
    return `{ ${select} ${value} ${assign} }`;
  });
  const slots = fields.map((_, index) => sparse ? fieldName(index) : `${fieldName(index)}.unwrap()`);
  return `{ ${declarations.join(" ")} ${entries.join(" ")} ${emitAggregate(slots)} }`;
}
