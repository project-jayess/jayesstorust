import { stringLiteral } from "./value-types.js";

export function storedFieldKey({ name, keyIndex }, slots) {
  return keyIndex === undefined ? stringLiteral(name) : `${slots}.${keyIndex}.as_ref().unwrap().clone()`;
}

export function emitClassFieldKeys(source, fields) {
  const keys = fields.map((field) => `slots.${field.index}.is_some().then(|| ${storedFieldKey(field, "slots")})`);
  return `{ let slots = ${source}.borrow(); [${keys.join(", ")}] }.into_iter().flatten()`;
}
