import { iteratorType, sequenceType } from "../semantic/value-types.js";
import { rustAggregateAbiType } from "./rust-aggregate-abi.js";
import { rustScalarAbiType } from "./rust-abi-scalars.js";
import { rustBorrowedBox } from "./rust-borrowed-box.js";
import { rustIteratorItem } from "./rust-iterator-type.js";
import { rustResult } from "./rust-result-type.js";
import { rustSharedPointerResult } from "./rust-shared-pointer.js";
import { rustBorrowedCow, rustCowContent } from "./rust-cow-type.js";
import { rustValueWrapper } from "./rust-value-wrapper.js";
import { rustDictionaryResult } from "./rust-dictionary-type.js";
import { rustMapRows } from "./rust-map-rows.js";
import { rustCollection } from "./rust-collection-type.js";
import { rustBorrowedTextItem } from "./rust-borrowed-text-item.js";
import { isRustOrderedValue } from "./rust-ordered-value.js";
import { rustNativeTextResult, rustNativeTextSlice } from "./rust-native-text-type.js";
import { rustPoll, rustPollShape } from "./rust-poll-type.js";
import { rustBorrowGuard } from "./rust-borrow-guard.js";
import { payloadEnumShape, rustPayloadEnum } from "./rust-payload-enum.js";
import { rustBorrowedOption, rustOptionInner, rustOptionLayout } from "./rust-option-type.js";
import { rustNestedSharedReference } from "./rust-nested-reference.js";
import { rustSequenceLayout } from "./rust-sequence-type.js";
import { rustSizedBoxInner } from "./rust-sized-box.js";

export function jayessRustReturnType(type, borrowed = false) {
  const nestedReference = rustNestedSharedReference(type);
  if (nestedReference) return jayessRustReturnType(nestedReference, true);
  if (rustNativeTextResult(type)) return "string";
  const guard = rustBorrowGuard(type);
  if (guard) return jayessRustReturnType(guard.content, !guard.sharedView);
  const sum = rustPayloadEnum(type);
  if (sum) return payloadEnumShape(sum, (payload) => jayessRustReturnType(payload, borrowed || sum.borrowed));
  const poll = rustPoll(type);
  if (poll) return rustPollShape(jayessRustReturnType(poll.inner, borrowed || poll.borrowed));
  const borrowedBox = rustBorrowedBox(type);
  if (borrowedBox) return jayessRustReturnType(borrowedBox, true);
  const wrapper = rustValueWrapper(type);
  if (wrapper?.pinned) return jayessRustReturnType(wrapper.output, wrapper.borrowOutput);
  if (wrapper) return jayessRustReturnType(wrapper.inner, borrowed || wrapper.borrowed);
  const result = rustResult(type);
  if (result) return jayessRustReturnType(result.success, borrowed || result.borrowed);
  const item = rustIteratorItem(type);
  if (item) {
    if (borrowed) return undefined;
    const element = jayessRustReturnType(item);
    return element && iteratorType(element, true);
  }
  const boxed = rustSizedBoxInner(type);
  if (boxed) return jayessRustReturnType(boxed, borrowed);
  const pointer = rustSharedPointerResult(type);
  if (pointer) return jayessRustReturnType(pointer.output, !pointer.unsized);
  const borrowedOption = rustBorrowedOption(type);
  const inner = rustOptionInner(borrowedOption ?? type);
  if (inner) return rustOptionLayout(jayessRustReturnType(inner, borrowed || Boolean(borrowedOption)))?.type;
  const shared = borrowed || type.startsWith("&");
  return rustAggregateAbiType(type, (field) => jayessRustReturnType(field, shared)) ?? returnCollection(type, borrowed);
}

function returnCollection(type, borrowed) {
  const cow = rustCowContent(rustBorrowedCow(type) ?? type);
  if (cow) {
    const view = `&${cow}`;
    if (cow === "str" || rustNativeTextSlice(cow) || rustSequenceLayout(view)) {
      return jayessRustReturnType(view, true);
    }
    return undefined;
  }
  const dictionary = rustDictionaryResult(type);
  if (dictionary) {
    const element = jayessRustReturnType(dictionary.value, borrowed || dictionary.borrowed);
    return element && { kind: "dictionary", element };
  }
  const map = rustMapRows(type);
  if (map) {
    const element = jayessRustReturnType(map.row, borrowed || map.borrowed);
    return element && sequenceType(element);
  }
  const collection = rustCollection(type);
  if (collection) {
    const { item, orderedItem, storedText } = collection;
    if (orderedItem && !storedText && !rustBorrowedTextItem(item) && !isRustOrderedValue(item)) return undefined;
    const element = jayessRustReturnType(item, borrowed || collection.borrowed);
    return element && sequenceType(element);
  }
  const sequence = rustSequenceLayout(type);
  if (!sequence || sequence.item === "u8") return rustScalarAbiType(type);
  const element = jayessRustReturnType(sequence.item, borrowed || !sequence.owned);
  return element && sequenceType(element);
}
