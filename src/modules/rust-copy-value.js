import { rustByteArrayLength, rustFixedArrayFields } from "./rust-fixed-array.js";
import { isRustConvertedNumber } from "./rust-number-types.js";
import { rustTupleFields } from "./rust-tuple-types.js";

export function isRustCopyValue(type) {
  if (["f64", "bool", "char", "()"].includes(type) || isRustConvertedNumber(type)) return true;
  if (rustByteArrayLength(type) !== undefined) return true;
  const optional = /^Option<(.+)>$/u.exec(type)?.[1];
  if (optional) return isRustCopyValue(optional);
  const array = /^\[(.+);\s*\d+\]$/u.exec(type);
  if (array) return Boolean(rustFixedArrayFields(type) && isRustCopyValue(array[1].trim()));
  const fields = rustTupleFields(type);
  return Boolean(fields?.every(isRustCopyValue));
}
