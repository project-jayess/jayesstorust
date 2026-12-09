import { isRustConvertedNumber } from "./rust-number-types.js";
import { rustTupleFields } from "./rust-tuple-types.js";
import { rustNativeText, rustNativeTextSlice } from "./rust-native-text-type.js";
import { rustBorrowedCow, rustCowContent } from "./rust-cow-type.js";
import { rustSharedPointerResult } from "./rust-shared-pointer.js";
import { rustBorrowedBox } from "./rust-borrowed-box.js";
import { rustBorrowedOption, rustOptionInner } from "./rust-option-type.js";
import { rustByteArrayLength } from "./rust-byte-types.js";
import { rustPinnedValue } from "./rust-pinned-value.js";
import { rustPoll } from "./rust-poll-type.js";
import { rustPayloadEnum } from "./rust-payload-enum.js";
import { rustResult, rustResultTypes } from "./rust-result-type.js";
import { isRustDisplayError } from "./rust-display-error.js";

export { rustByteArrayLength };

const elements = new Set(["f64", "bool", "char", "String", "&str", "&'static str", "()"]);
const shape = /^(?:&(?:'static )?)?\[(.+);\s*(0|[1-9][0-9]*)\]$/u;

export function rustFixedArrayFields(type) {
  const array = rustFixedArrayLayout(type);
  return array && Array(array.length).fill(array.element);
}

export function rustFixedArrayLayout(type) {
  const outer = shape.exec(type);
  if (!outer || rustByteArrayLength(type) !== undefined || expandedSlots(type) > 256) return undefined;
  return { element: outer[1].trim(), length: Number(outer[2]) };
}

function expandedSlots(type) {
  if (type.startsWith("&mut ")) return Infinity;
  const referent = /^&(?:'static )?(.+)$/u.exec(type)?.[1];
  if (rustByteArrayLength(type) !== undefined || elements.has(type) || elements.has(referent) ||
      isRustConvertedNumber(referent ?? type) || rustNativeText(type) || referent === "[u8]" || referent === "Vec<u8>") return 0;
  const array = shape.exec(type);
  if (array) {
    const length = Number(array[2]);
    if (length > 32) return Infinity;
    // Account for every copy of the nested shape in the emitted positional tuple.
    return Math.max(1, length) * (1 + expandedSlots(array[1].trim()));
  }
  const optional = rustOptionInner(rustBorrowedOption(type) ?? type);
  if (optional) return 1 + expandedSlots(optional);
  const poll = rustPoll(type);
  if (poll) return 1 + expandedSlots(poll.inner);
  const sum = rustPayloadEnum(type);
  if (sum) return 1 + sum.variants.reduce((slots, { payload }) => slots + expandedSlots(payload), 0);
  const result = rustResultTypes(type);
  if (result) {
    const errorSlots = expandedSlots(result.failure);
    const displayOnly = errorSlots === Infinity && isRustDisplayError(result.failure);
    return 1 + expandedSlots(result.success) + (displayOnly ? 0 : errorSlots);
  }
  const alias = rustResult(type);
  if (alias) return 1 + expandedSlots(alias.success);
  const tuple = rustTupleFields(type);
  if (tuple) return tuple.reduce((total, field) => total + 1 + expandedSlots(field), 0);
  const pinned = rustPinnedValue(type);
  if (pinned) return 1 + expandedSlots(pinned.input);
  const pointer = rustSharedPointerResult(type);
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

