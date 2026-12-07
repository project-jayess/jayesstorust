import { rustByteArrayLength, rustFixedArrayFields } from "./rust-fixed-array.js";
import { isRustConvertedNumber } from "./rust-number-types.js";
import { rustTupleFields } from "./rust-tuple-types.js";
import { rustValueWrapper } from "./rust-value-wrapper.js";
import { rustCowContent } from "./rust-cow-type.js";
import { rustSharedPointer } from "./rust-shared-pointer.js";
import { rustNativeText, rustNativeTextSlice } from "./rust-native-text-type.js";

export function isRustOrderedValue(type) {
  if (type.includes("&")) return false;
  if (["String", "bool", "char", "Box<str>", "()"].includes(type) || rustByteArrayLength(type) !== undefined) return true;
  if (rustNativeText(type)) return true;
  if (isRustConvertedNumber(type)) return type !== "f32";
  const cow = rustCowContent(type);
  if (cow) return cow === "str" || Boolean(rustNativeTextSlice(cow)) || isRustOrderedValue(cow.slice(1, -1));
  const pointer = rustSharedPointer(type);
  if (pointer) return isRustOrderedValue(pointer.input);
  const wrapper = rustValueWrapper(type);
  if (wrapper?.name === "Reverse") return isRustOrderedValue(wrapper.inner);
  const inner = /^(?:Option|Vec|Box)<(.+)>$/u.exec(type)?.[1];
  if (inner) {
    const sliceItem = type.startsWith("Box<") && !/;\s*\d+\]$/u.test(inner) && /^\[(.+)\]$/u.exec(inner)?.[1];
    return isRustOrderedValue(sliceItem || inner);
  }
  const tuple = rustTupleFields(type);
  if (tuple) return tuple.length <= 12 && tuple.every(isRustOrderedValue);
  const arrayItem = /^\[(.+);\s*\d+\]$/u.exec(type)?.[1];
  return Boolean(arrayItem && rustFixedArrayFields(type) && isRustOrderedValue(arrayItem.trim()));
}
