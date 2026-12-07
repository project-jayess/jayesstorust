import { emitThrow } from "./emit-exceptions.js";

export function emitBytesValue(vector) {
  return `std::rc::Rc::new(std::cell::RefCell::new(${vector}))`;
}

export function emitByteSlice(value, start, end) {
  return `{
    let bytes = ${value};
    let start = ${start};
    let end = ${end === undefined ? "None::<f64>" : `Some(${end})`};
    let bytes = bytes.borrow();
    let bound = |index: f64| {
      if index.fract() != 0.0 {
        ${emitThrow('"bytes.slice: bounds must be finite integers"')}
      }
      (index as usize).min(bytes.len())
    };
    let start = bound(start);
    let end = end.map_or(bytes.len(), bound).max(start);
    ${emitBytesValue("bytes[start..end].to_vec()")}
  }`;
}

const pairOperations = new Map([
  ["bytes.concat", emitBytesValue("[left.as_slice(), right.as_slice()].concat()")],
  ["bytes.equals", "*left == *right"],
  ["bytes.secureEquals", "bool::from(jayess_subtle::ConstantTimeEq::ct_eq(left.as_slice(), right.as_slice()))"],
  ["bytes.compare", "left.as_slice().cmp(right.as_slice()) as i8 as f64"],
  ["bytes.startsWith", "left.starts_with(right.as_slice())"],
  ["bytes.endsWith", "left.ends_with(right.as_slice())"],
]);

export function emitBytePair(operation, left, right) {
  const expression = pairOperations.get(operation);
  if (!expression) throw new TypeError(`Unsupported bytes intrinsic: ${operation}`);
  return `{ let left = ${left}; let right = ${right};
    let left = left.borrow(); let right = right.borrow(); ${expression} }`;
}
