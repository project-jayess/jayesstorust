import { emitJson } from "./emit-json.js";
import { emitJsonAccess } from "./emit-json-access.js";

export function emitExpressContext(operation, [source, name, value], [receiver, , type]) {
  const context = receiver === "expressSession" ? `(${source}).values` : source;
  if (operation === "set") {
    const json = type === "jsonValue" ? value : emitJsonAccess("json.parse", [emitJson(value, type)]);
    return `{ let context = ${context}; let key = ${name}; let item = ${json};
      context.borrow_mut().insert(key.to_string(), item);
    }`;
  }
  const read = { get: "borrow().get(key.as_ref()).cloned()", has: "borrow().contains_key(key.as_ref())",
    delete: "borrow_mut().remove(key.as_ref()).is_some()" };
  return `{ let context = ${context}; let key = ${name}; let result = context.${read[operation]}; result }`;
}
