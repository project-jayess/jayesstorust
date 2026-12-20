import { nullable, sequenceType } from "../semantic/value-types.js";
import { rustAggregateAbiType, rustAggregateFields } from "./rust-aggregate-abi.js";
import { rustScalarAbiType } from "./rust-abi-scalars.js";
import { rustBorrowedBox } from "./rust-borrowed-box.js";
import { rustByteArrayLength } from "./rust-fixed-array.js";
import { isRustConvertedNumber } from "./rust-number-types.js";
import { rustSharedPointer } from "./rust-shared-pointer.js";
import { rustBorrowedCow, rustCowContent } from "./rust-cow-type.js";
import { rustValueWrapper } from "./rust-value-wrapper.js";
import { rustBorrowedMapItem, rustDictionary } from "./rust-dictionary-type.js";
import { rustMapRows } from "./rust-map-rows.js";
import { rustBorrowedTextCollectionItem, rustCollection } from "./rust-collection-type.js";
import { rustBorrowedTextItem } from "./rust-borrowed-text-item.js";
import { isRustOrderedValue } from "./rust-ordered-value.js";
import { rustNativeText, rustNativeTextSlice } from "./rust-native-text-type.js";
import { rustStoredTextItem } from "./rust-stored-text-item.js";
import { rustPoll, rustPollShape } from "./rust-poll-type.js";
import { payloadEnumShape, rustInputPayloadEnum } from "./rust-payload-enum.js";
import { rustBorrowedOption, rustOptionInner, rustOptionLayout } from "./rust-option-type.js";
import { rustSequenceLayout } from "./rust-sequence-type.js";
import { rustBorrowedRow } from "./rust-borrowed-row.js";
import { rustSizedBoxInner } from "./rust-sized-box.js";
import { isRustWindow } from "./rust-window-type.js";

export { rustAggregateFields } from "./rust-aggregate-abi.js";
export { rustReferencedScalar } from "./rust-abi-scalars.js";
export { jayessRustReturnType } from "./rust-return-type.js";

export function jayessRustType(type) {
  return isRustWindow(type) ? "nativeWindow" : inputType(type, true);
}

function inputType(type, allowBorrowedItems) {
  if (type.includes("&'static ")) return undefined;
  const map = (inner) => inputType(inner, allowBorrowedItems);
  const sum = rustInputPayloadEnum(type);
  if (sum) return payloadEnumShape(sum, map);
  const poll = rustPoll(type);
  if (poll) return rustPollShape(map(poll.inner));
  const borrowedBox = rustBorrowedBox(type);
  if (borrowedBox) return map(borrowedBox);
  const wrapper = rustValueWrapper(type);
  if (wrapper) return map(wrapper.input);
  const boxed = rustSizedBoxInner(type);
  if (boxed) return map(boxed);
  const shared = rustSharedPointer(type);
  if (shared) return map(shared.input);
  const inner = rustOptionInner(rustBorrowedOption(type) ?? type);
  if (inner) return rustOptionLayout(map(inner))?.type;
  return rustAggregateAbiType(type, map) ?? inputLeaf(type, allowBorrowedItems);
}

const sequenceItems = new Set(["f64", "bool", "char", "String", "()"]);

function isOwnedSequenceItem(type) {
  // Element conversion can clone a Jayess value into a short-lived Rust local.
  // Any references required by a collection must come from longer-lived input storage.
  if (type.includes("&")) return false;
  const inner = rustOptionInner(type);
  if (inner) return isOwnedSequenceItem(inner);
  const sum = rustInputPayloadEnum(type);
  if (sum) return sum.variants.every(({ payload }) => isOwnedSequenceItem(payload));
  const poll = rustPoll(type);
  if (poll) return isOwnedSequenceItem(poll.inner);
  if (rustByteArrayLength(type) !== undefined) return true;
  const wrapper = rustValueWrapper(type);
  if (wrapper) return Boolean(inputType(wrapper.input, false));
  const pointer = rustSharedPointer(type);
  if (pointer) return Boolean(inputType(pointer.input, false));
  if (type === "Box<str>" || rustNativeText(type)?.ownership === "boxedSlice") return true;
  const boxed = rustSizedBoxInner(type);
  if (boxed) return isOwnedSequenceItem(boxed);
  const dictionary = rustDictionary(type);
  if (dictionary) return !dictionary.borrowsEntries && Boolean(inputLeaf(type, false));
  if (rustCollection(type) || rustMapRows(type)) return Boolean(inputLeaf(type, false));
  const fields = rustAggregateFields(type);
  if (fields) return fields.every(isOwnedSequenceItem);
  if (type.startsWith("Vec<") || type.startsWith("Box<[")) {
    const item = rustSequenceLayout(type)?.item;
    return Boolean(item && isOwnedSequenceItem(item));
  }
  return sequenceItems.has(type) || isRustConvertedNumber(type) || rustNativeText(type)?.ownership === "ownedBuffer"
    || Boolean(rustCowContent(type) && inputLeaf(type, false));
}

export function rustSequenceItem(type, allowBorrowedItems = true) {
  const item = rustSequenceLayout(type)?.item;
  if (!item || item === "u8") return undefined;
  const scalar = rustOptionInner(item) ?? item;
  const borrowed = allowBorrowedItems && (rustBorrowedTextItem(item) || rustStoredTextItem(item) ||
    rustBorrowedMapItem(scalar) || rustBorrowedTextCollectionItem(scalar) || rustBorrowedSequenceRow(item));
  return borrowed || isOwnedSequenceItem(scalar) ? item : undefined;
}

export function rustBorrowedSequenceRow(item) {
  if (rustBorrowedTextItem(item) || rustStoredTextItem(item)) return undefined;
  return rustBorrowedRow(item, isOwnedSequenceItem);
}

export function rustSequenceElement(type, allowBorrowedItems = true) {
  const item = rustSequenceItem(type, allowBorrowedItems);
  if (!item) return undefined;
  const plan = allowBorrowedItems && rustBorrowedSequenceRow(item);
  if (plan) return inputType(plan.storage, false);
  const optional = rustOptionInner(item);
  const scalar = optional ?? item;
  const borrowedRow = rustBorrowedMapItem(scalar) || rustBorrowedTextCollectionItem(scalar);
  const element = borrowedRow ? inputLeaf(scalar, true)
    : (rustBorrowedTextItem(item) || rustStoredTextItem(item)) ? "string" : inputType(scalar, true);
  return optional ? rustOptionLayout(element)?.type : element;
}

function inputLeaf(type, allowBorrowedItems) {
  if (rustNativeText(type)) return "string";
  const collection = rustCollection(type);
  if (collection) {
    const { item, orderedItem } = collection;
    const text = collection.storedText ?? rustBorrowedTextItem(item);
    if (text) {
      return allowBorrowedItems ? sequenceType(text.optional ? nullable("string") : "string") : undefined;
    }
    const supported = orderedItem ? isRustOrderedValue(item) : isOwnedSequenceItem(item);
    const element = supported && inputType(item, true);
    return element ? sequenceType(element) : undefined;
  }
  const dictionary = rustDictionary(type);
  if (dictionary) {
    if (dictionary.borrowsEntries && !allowBorrowedItems) return undefined;
    const text = dictionary.borrowedValue ?? dictionary.storedValue;
    const element = text ? (text.optional ? nullable("string") : "string") : inputType(dictionary.value, true);
    return element && { kind: "dictionary", element };
  }
  const cow = rustCowContent(rustBorrowedCow(type) ?? type);
  if (cow === "str" || rustNativeTextSlice(cow)) return "string";
  if (cow === "[u8]") return "bytes";
  if (cow) {
    const element = rustSequenceElement(`&${cow}`, allowBorrowedItems);
    return element && sequenceType(element);
  }
  const mapRows = rustMapRows(type);
  const element = rustSequenceElement(mapRows?.inputSequence ?? type, allowBorrowedItems);
  return element ? sequenceType(element) : rustScalarAbiType(type);
}
