import { emitBytesValue } from "./emit-byte-ranges.js";
import { emitThrow } from "./emit-exceptions.js";

export const checkedByte = (name) => `if !((0.0..=255.0).contains(&value) && value.fract() == 0.0) {
  ${emitThrow(`"bytes.${name}: value must be an integer from 0 to 255"`)}
}`;

export function emitBytesFromArray(code, type) {
  const array = type.kind === "array" ? `[${type.fields.map((_, index) => `array.${index}`).join(", ")}]` : "array";
  const borrow = type.kind === "sequence" ? "" : "let array = array.borrow();";
  return `{ let array = ${code}; ${borrow}
    let bytes = ${array}.iter().copied().map(|value: f64| {
      ${checkedByte("fromArray")}
      value as u8
    }).collect::<Vec<u8>>();
    ${emitBytesValue("bytes")}
  }`;
}

