import { isMutableRustBytes, rustByteArrayLength } from "./rust-byte-types.js";
import { isRustConvertedNumber } from "./rust-number-types.js";

const types = new Map([
  ["f64", "number"], ["bool", "boolean"], ["String", "string"],
  ["&str", "string"], ["&'static str", "string"], ["()", "null"],
  ["Vec<u8>", "bytes"], ["&[u8]", "bytes"], ["&'static [u8]", "bytes"],
  ["Box<[u8]>", "bytes"], ["Box<str>", "string"],
  ["&Vec<u8>", "bytes"], ["&'static Vec<u8>", "bytes"],
  ["&String", "string"], ["&'static String", "string"],
  ["char", "string"],
]);

export function rustReferencedScalar(type) {
  const scalar = /^&(?:'static )?(.+)$/u.exec(type)?.[1];
  return scalar === "f64" || scalar === "bool" || scalar === "char" || isRustConvertedNumber(scalar)
    ? scalar : undefined;
}

export function rustScalarAbiType(type) {
  const scalar = rustReferencedScalar(type) ?? type;
  if (isRustConvertedNumber(scalar)) return "number";
  if (isMutableRustBytes(scalar) || rustByteArrayLength(scalar) !== undefined) return "bytes";
  return types.get(scalar);
}
