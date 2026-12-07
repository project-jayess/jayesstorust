import { emitThrow } from "./emit-exceptions.js";
import { emitBytePair, emitByteSlice, emitBytesValue } from "./emit-byte-ranges.js";
import { checkedByte, emitBytesFromArray } from "./emit-byte-conversion.js";

const checkedIndex = (name) => `if !(index >= 0.0 && index.fract() == 0.0 && index < usize::MAX as f64) {
  ${emitThrow(`"bytes.${name}: index must be a nonnegative integer in range"`)}
}`;

export function emitBytes(operation, [value, second, third], [type]) {
  switch (operation) {
    case "bytes.fromArray":
      return emitBytesFromArray(value, type);
    case "bytes.toArray":
      return `{ let bytes = ${value};
        let items = bytes.borrow().iter().copied().map(f64::from).collect::<Vec<_>>();
        std::rc::Rc::new(items) }`;
    case "bytes.fromUtf8":
      return emitBytesValue(`(${value}).as_bytes().to_vec()`);
    case "bytes.toUtf8":
      return `{ let bytes = ${value}; let bytes = bytes.borrow();
        let text = std::str::from_utf8(&bytes).unwrap_or_else(|error| {
          ${emitThrow('format!("bytes.toUtf8: {}", error)')}
        });
        std::rc::Rc::<str>::from(text) }`;
    case "bytes.length":
      return `{ let bytes = ${value}; let length = bytes.borrow().len(); length as f64 }`;
    case "bytes.get":
      return `{ let bytes = ${value}; let index = ${second}; ${checkedIndex("get")}
        let value = bytes.borrow().get(index as usize).copied().unwrap_or_else(|| {
          ${emitThrow('"bytes.get: index out of bounds"')}
        });
        value as f64 }`;
    case "bytes.set":
      return `{ let bytes = ${value}; let index = ${second}; let value = ${third}; ${checkedIndex("set")}
        ${checkedByte("set")}
        { let mut items = bytes.borrow_mut();
          let slot = items.get_mut(index as usize).unwrap_or_else(|| {
            ${emitThrow('"bytes.set: index out of bounds"')}
          });
          *slot = value as u8;
        }
        bytes }`;
    case "bytes.fill":
      return `{ let bytes = ${value}; let value = ${second}; ${checkedByte("fill")}
        bytes.borrow_mut().fill(value as u8);
        bytes }`;
    case "bytes.slice":
      return emitByteSlice(value, second, third);
    default:
      return emitBytePair(operation, value, second);
  }
}
