import { arrayType, iteratorType, nullable, sequenceType } from "../semantic/value-types.js";
import { rustBorrowedBox } from "./rust-borrowed-box.js";
import { rustBorrowedTuple, rustTupleFields } from "./rust-tuple-types.js";
import { rustByteArrayLength, rustFixedArrayFields } from "./rust-fixed-array.js";
import { isRustConvertedNumber } from "./rust-number-types.js";
import { rustIteratorItem } from "./rust-iterator-type.js";
import { rustResult } from "./rust-result-type.js";
import { isMutableRustBytes } from "./rust-byte-types.js";
import { rustSharedPointer, rustSharedPointerResult } from "./rust-shared-pointer.js";
import { rustBorrowedCow, rustCowContent } from "./rust-cow-type.js";
import { rustValueWrapper } from "./rust-value-wrapper.js";
import { rustBorrowedMapItem, rustDictionary } from "./rust-dictionary-type.js";
import { rustBorrowedTextCollectionItem, rustCollection } from "./rust-collection-type.js";
import { rustBorrowedTextItem } from "./rust-borrowed-text-item.js";
import { isRustOrderedValue } from "./rust-ordered-value.js";
import { rustNativeText, rustNativeTextResult, rustNativeTextSlice } from "./rust-native-text-type.js";
import { rustStoredTextItem } from "./rust-stored-text-item.js";
import { rustPoll } from "./rust-poll-type.js";
import { rustBorrowGuard } from "./rust-borrow-guard.js";
import { payloadEnumShape, rustPayloadEnum } from "./rust-payload-enum.js";
import { rustBorrowedOption, rustOptionInner, rustOptionLayout } from "./rust-option-type.js";
import { rustNestedSharedReference } from "./rust-nested-reference.js";
import { rustSequenceLayout } from "./rust-sequence-type.js";
import { rustBorrowedRow } from "./rust-borrowed-row.js";
import { rustSizedBoxInner } from "./rust-sized-box.js";

export function rustAggregateFields(type) {
  return rustTupleFields(rustBorrowedTuple(type) ?? type) ?? rustFixedArrayFields(type);
}

const types = new Map([
  ["f64", "number"], ["bool", "boolean"], ["String", "string"],
  ["&str", "string"], ["&'static str", "string"], ["()", "null"],
  ["Vec<u8>", "bytes"], ["&[u8]", "bytes"], ["&'static [u8]", "bytes"],
  ["Box<[u8]>", "bytes"], ["Box<str>", "string"],
  ["&Vec<u8>", "bytes"], ["&'static Vec<u8>", "bytes"],
  ["&String", "string"], ["&'static String", "string"],
  ["char", "string"],
]);

export function jayessRustType(type) {
  return inputType(type, true);
}

function inputType(type, allowBorrowedItems) {
  if (type.includes("&'static ")) return undefined;
  const map = (inner) => inputType(inner, allowBorrowedItems);
  const sum = rustPayloadEnum(type);
  if (sum) return payloadEnumShape(sum, map);
  const poll = rustPoll(type);
  if (poll) return pollShape(map(poll.inner));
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
  const fields = rustAggregateFields(type);
  if (fields) {
    const elements = fields.map(map);
    return elements.includes(undefined) ? undefined : arrayType(elements);
  }
  return valueLeaf(type, allowBorrowedItems);
}

const sequenceItems = new Set(["f64", "bool", "char", "String", "()"]);

function isOwnedSequenceItem(type) {
  // Element conversion can clone a Jayess value into a short-lived Rust local.
  // Any references required by a collection must come from longer-lived input storage.
  if (type.includes("&")) return false;
  const inner = rustOptionInner(type);
  if (inner) return isOwnedSequenceItem(inner);
  const sum = rustPayloadEnum(type);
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
  if (dictionary) return !dictionary.borrowsEntries && Boolean(valueLeaf(type, false));
  if (rustCollection(type)) return Boolean(valueLeaf(type, false));
  const fields = rustAggregateFields(type);
  if (fields) return fields.every(isOwnedSequenceItem);
  if (type.startsWith("Vec<") || type.startsWith("Box<[")) {
    const item = rustSequenceLayout(type)?.item;
    return Boolean(item && isOwnedSequenceItem(item));
  }
  return sequenceItems.has(type) || isRustConvertedNumber(type) || rustNativeText(type)?.ownership === "ownedBuffer"
    || Boolean(rustCowContent(type) && valueLeaf(type, false));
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
  const element = borrowedRow ? valueLeaf(scalar)
    : (rustBorrowedTextItem(item) || rustStoredTextItem(item)) ? "string" : jayessRustType(scalar);
  return optional ? rustOptionLayout(element)?.type : element;
}

function valueLeaf(type, allowBorrowedItems = true) {
  if (rustNativeText(type)) return "string";
  const collection = rustCollection(type);
  if (collection) {
    const { item, orderedItem } = collection;
    const text = collection.storedText ?? rustBorrowedTextItem(item);
    if (text) {
      return allowBorrowedItems ? sequenceType(text.optional ? nullable("string") : "string") : undefined;
    }
    const supported = orderedItem ? isRustOrderedValue(item) : isOwnedSequenceItem(item);
    const element = supported && jayessRustType(item);
    return element ? sequenceType(element) : undefined;
  }
  const dictionary = rustDictionary(type);
  if (dictionary) {
    if (dictionary.borrowsEntries && !allowBorrowedItems) return undefined;
    const text = dictionary.borrowedValue ?? dictionary.storedValue;
    const element = text ? (text.optional ? nullable("string") : "string") : jayessRustType(dictionary.value);
    return element && { kind: "dictionary", element };
  }
  const cow = rustCowContent(rustBorrowedCow(type) ?? type);
  if (cow === "str" || rustNativeTextSlice(cow)) return "string";
  if (cow === "[u8]") return "bytes";
  if (cow) {
    const element = rustSequenceElement(`&${cow}`, allowBorrowedItems);
    return element && sequenceType(element);
  }
  const scalar = rustReferencedScalar(type);
  if (scalar) return valueLeaf(scalar);
  if (isRustConvertedNumber(type)) return "number";
  if (isMutableRustBytes(type) || rustByteArrayLength(type) !== undefined) return "bytes";
  const element = rustSequenceElement(type, allowBorrowedItems);
  return element ? sequenceType(element) : types.get(type);
}

export function rustReferencedScalar(type) {
  const scalar = /^&(?:'static )?(.+)$/u.exec(type)?.[1];
  return scalar === "f64" || scalar === "bool" || scalar === "char" || isRustConvertedNumber(scalar)
    ? scalar : undefined;
}
export function jayessRustReturnType(type, borrowed = false) {
  const nestedReference = rustNestedSharedReference(type);
  if (nestedReference) return jayessRustReturnType(nestedReference, true);
  if (rustNativeTextResult(type)) return "string";
  const guard = rustBorrowGuard(type);
  if (guard) return jayessRustReturnType(guard.content, !guard.sharedView);
  const sum = rustPayloadEnum(type);
  if (sum) return payloadEnumShape(sum, (payload) => jayessRustReturnType(payload, borrowed || sum.borrowed));
  const poll = rustPoll(type);
  if (poll) return pollShape(jayessRustReturnType(poll.inner, borrowed || poll.borrowed));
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
  const fields = rustAggregateFields(type);
  if (!fields) {
    const sequence = rustSequenceLayout(type);
    if (!sequence || sequence.item === "u8") return valueLeaf(type);
    const element = jayessRustReturnType(sequence.item, borrowed || !sequence.owned);
    return element && sequenceType(element);
  }
  const shared = borrowed || type.startsWith("&");
  const elements = fields.map((field) => jayessRustReturnType(field, shared));
  return elements.includes(undefined) ? undefined : arrayType(elements);
}

function pollShape(value) {
  return value && nullable(arrayType([value]));
}
