import { emitScalarSlotRead } from "./emit-scalar-slot.js";
import { readField } from "./emit-object.js";
import { convertValue } from "./emit-union.js";
import { emitArraySearch } from "./emit-array-search.js";
import { emitArrayCopy } from "./emit-array-copies.js";
import { emitArrayCallback } from "./emit-array-callback.js";
import { emitArrayJoin, emitArraySort } from "./emit-array-ordering.js";
import { copyRestTail, validArrayIndex as validIndex } from "./emit-rest-array.js";

export function emitArrayIntrinsic(operation, args, types, result) {
  const [array, second, third] = args;
  const element = types[0].element;
  switch (operation) {
    case "array.indexOf":
    case "array.includes":
      return emitArraySearch(operation, args, types);
    case "array.slice":
    case "array.concat":
    case "array.reverse":
      return emitArrayCopy(operation, args, types, result);
    case "array.map":
    case "array.filter":
    case "array.reduce":
    case "array.find":
    case "array.findIndex":
    case "array.some":
    case "array.every":
      return emitArrayCallback(operation, args, types);
    case "array.join":
      return emitArrayJoin(args, types);
    case "array.sort":
      return emitArraySort(args, types, result);
    case "array.mutable": {
      if (types[0].restMinimum !== undefined) return copyRestTail(array, 0);
      const fields = types[0].fields.map(([, type], index) =>
        convertValue(readField("source", { type, index }), type, result.element));
      return `{ let source = ${array}; std::rc::Rc::new(std::cell::RefCell::new(vec![${fields.join(", ")}])) }`;
    }
    case "array.length":
      return `{ let array = ${array}; let length = array.borrow().len(); length as f64 }`;
    case "array.push":
      return `{ let array = ${array}; let value = ${convertValue(second, types[1], element)};
        let mut items = array.borrow_mut(); items.push(value); items.len() as f64 }`;
    case "array.pop":
      return emitScalarSlotRead(`let array = ${array}; let value = array.borrow_mut().pop();`, element);
    case "array.snapshot":
      return `{ let array = ${array}; let snapshot = array.borrow().clone(); std::rc::Rc::new(snapshot) }`;
    case "array.get":
      return emitScalarSlotRead(`let array = ${array}; let index = ${second};
        let value = if ${validIndex("index")} { array.borrow().get(index as usize).cloned() } else { None };`, element);
    case "array.resize":
      return `{ let array = ${array}; let length = ${second}; let fill = ${convertValue(third, types[2], element)};
        assert!(${validIndex("length")}, "Jayess array length must be a nonnegative integer");
        array.borrow_mut().resize(length as usize, fill); }`;
    default:
      throw new TypeError(`Unsupported array intrinsic: ${operation}`);
  }
}

