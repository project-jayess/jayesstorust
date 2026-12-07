import { emitScalarSlotRead } from "./emit-scalar-slot.js";
import { readField } from "./emit-object.js";
import { convertValue } from "./emit-union.js";
import { stringLiteral } from "./value-types.js";
import { emitObjectEnumeration } from "./emit-object-enumeration.js";
import { emitObjectFromEntries } from "./emit-object-from-entries.js";
import { emitObjectAssign } from "./emit-object-assign.js";

export function emitObjectIntrinsic(operation, args, types, result) {
  const [object, key, value] = args;
  const element = types[0].element;
  const setup = `let object = ${object}; let key = ${key};`;
  switch (operation) {
    case "object.keys":
    case "object.values":
    case "object.entries":
      return emitObjectEnumeration(operation, object, types[0], result);
    case "object.fromEntries":
      return emitObjectFromEntries(object, types[0], result);
    case "object.assign":
      return emitObjectAssign(args, types);
    case "object.mutable": {
      const fields = types[0].fields.map(([name, type], index) =>
        `(${stringLiteral(name)}, ${convertValue(readField("source", { type, index }), type, result.element)})`);
      return `{ let source = ${object};
        std::rc::Rc::new(std::cell::RefCell::new(std::collections::BTreeMap::from([${fields.join(", ")}]))) }`;
    }
    case "object.get":
      return emitScalarSlotRead(`${setup} let value = object.borrow().get(&key).cloned();`, element);
    case "object.has":
      return `{ ${setup} let present = object.borrow().contains_key(&key); present }`;
    case "object.set":
      return `{ ${setup} let value = ${convertValue(value, types[2], element)}; object.borrow_mut().insert(key, value); }`;
    case "object.remove":
      return `{ ${setup} let removed = object.borrow_mut().remove(&key).is_some(); removed }`;
    default:
      throw new TypeError(`Unsupported object intrinsic: ${operation}`);
  }
}
