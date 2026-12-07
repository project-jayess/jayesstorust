import { isRustConvertedNumber } from "./rust-number-types.js";
import { rustTupleFields } from "./rust-tuple-types.js";
import { rustNativeText, rustNativeTextSlice } from "./rust-native-text-type.js";
import { rustBorrowedCow, rustCowContent } from "./rust-cow-type.js";
import { rustSharedPointer } from "./rust-shared-pointer.js";
import { rustBorrowedBox } from "./rust-borrowed-box.js";
import { rustBorrowedOption, rustOptionInner } from "./rust-option-type.js";

const elements = new Set(["f64", "bool", "char", "String", "&str", "&'static str", "()"]);
const shape = /^(?:&(?:'static )?)?\[(.+);\s*(0|[1-9][0-9]*)\]$/u;

export function rustByteArrayLength(type) {
  return /^(?:&(?:'static |mut )?)?\[u8\s*;\s*(0|[1-9][0-9]*)\]$/u.exec(type)?.[1];
}

export function rustFixedArrayFields(type) {
  const outer = shape.exec(type);
  if (!outer || rustByteArrayLength(type) !== undefined || expandedSlots(type) > 256) return undefined;
  const element = outer[1].trim();
  return Array(Number(outer[2])).fill(element);
}

function expandedSlots(type) {
  if (type.startsWith("&mut ")) return Infinity;
  if (rustByteArrayLength(type) !== undefined || elements.has(type) || isRustConvertedNumber(type) || rustNativeText(type)) return 0;
  const array = shape.exec(type);
  if (array) {
    const length = Number(array[2]);
    if (length > 32) return Infinity;
    // Account for every copy of the nested shape in the emitted positional tuple.
    return Math.max(1, length) * (1 + expandedSlots(array[1].trim()));
  }
  const optional = rustOptionInner(rustBorrowedOption(type) ?? type);
  if (optional) return 1 + expandedSlots(optional);
  const tuple = rustTupleFields(type);
  if (tuple) return tuple.reduce((total, field) => total + 1 + expandedSlots(field), 0);
  const pointer = rustSharedPointer(type);
  if (pointer) return 1 + expandedSlots(pointer.input);
  const borrowedBox = rustBorrowedBox(type);
  if (borrowedBox) return 1 + expandedSlots(borrowedBox);
  const boxed = /^Box<(.+)>$/u.exec(type)?.[1];
  if (boxed === "str") return 1;
  if (boxed) {
    const slice = !shape.test(boxed) && /^\[(.+)\]$/u.exec(boxed)?.[1];
    return 1 + expandedSlots(slice || boxed);
  }
  const cow = rustCowContent(rustBorrowedCow(type) ?? type);
  if (cow === "str" || rustNativeTextSlice(cow)) return 1;
  if (cow) return 1 + expandedSlots(cow.slice(1, -1));
  return Infinity;
}

