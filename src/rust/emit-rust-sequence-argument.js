import { rustBorrowedSequenceRow, rustSequenceElement, rustSequenceItem } from "../modules/rust-abi-types.js";
import { rustOptionInner } from "../modules/rust-option-type.js";
import { isRustConvertedNumber } from "../modules/rust-number-types.js";
import { emitRustNumberArgument } from "./emit-rust-number.js";
import { emitRustCharArgument } from "./emit-rust-char.js";
import { requiresRecursiveItemConversion } from "./rust-sequence-item-conversion.js";
import { rustBorrowedMapItem } from "../modules/rust-dictionary-type.js";
import { prepareBorrowedMapSequence } from "./emit-rust-borrowed-map-sequence.js";
import { rustBorrowedTextCollectionItem } from "../modules/rust-collection-type.js";
import { prepareRustBorrowedCollectionRows } from "./emit-rust-collection.js";
import { rustBorrowedTextItem } from "../modules/rust-borrowed-text-item.js";
import { emitRustBorrowedTextItem } from "./emit-rust-borrowed-text-item.js";
import { rustStoredTextItem } from "../modules/rust-stored-text-item.js";
import { prepareRustStoredTextSequence } from "./emit-rust-stored-text-sequence.js";
import { prepareRustBorrowedRowSequence } from "./emit-rust-borrowed-row-sequence.js";

export function prepareRustSequenceArgument(type, value, setup, lifted, prepareItem) {
  const element = rustSequenceElement(type);
  if (!element) return undefined;

  const item = rustSequenceItem(type);
  const borrowedRow = rustBorrowedSequenceRow(item);
  if (borrowedRow) {
    const converted = prepareRustBorrowedRowSequence(borrowedRow, value, setup, lifted, prepareItem);
    return finishRustSequenceArgument(type, value, setup, lifted, converted);
  }
  const inner = rustOptionInner(item);
  const scalar = inner ?? item;
  const storedText = rustStoredTextItem(item);
  if (storedText) {
    const converted = prepareRustStoredTextSequence(storedText, value, setup, lifted, prepareItem);
    return finishRustSequenceArgument(type, value, setup, lifted, converted);
  }
  const borrowedMap = rustBorrowedMapItem(scalar);
  if (borrowedMap) {
    const converted = prepareBorrowedMapSequence(borrowedMap, value, setup, lifted, Boolean(inner), prepareItem);
    return finishRustSequenceArgument(type, value, setup, lifted, converted);
  }
  const borrowedCollection = rustBorrowedTextCollectionItem(scalar);
  if (borrowedCollection) {
    const converted = prepareRustBorrowedCollectionRows(borrowedCollection, value, setup, lifted, Boolean(inner), prepareItem);
    return finishRustSequenceArgument(type, value, setup, lifted, converted);
  }
  let convert;
  let iterator = "iter()";
  const borrowedText = rustBorrowedTextItem(item);
  if (borrowedText) {
    convert = emitRustBorrowedTextItem(borrowedText);
  } else if (requiresRecursiveItemConversion(item)) {
    const itemSetup = [];
    const converted = prepareItem(item, "item", itemSetup);
    convert = `|item| {
      let item = item.clone();
      ${itemSetup.join(" ")}
      let converted = ${converted};
      converted
    }`;
  } else if (isRustConvertedNumber(scalar)) {
    convert = `|item| ${emitRustNumberArgument(scalar, "item", Boolean(inner))}`;
    iterator = "iter().copied()";
  } else if (element === "string" || element.inner === "string") {
    const text = scalar === "char" ? emitRustCharArgument("text")
      : scalar === "String" ? "text.to_string()" : "text.as_ref()";
    convert = inner ? `|item| item.as_ref().map(|text| ${text})` : `|text| ${text}`;
  }
  if (!convert) {
    const method = type.startsWith("Box") ? "to_vec().into_boxed_slice()" : type.startsWith("Vec") ? "to_vec()" : "as_slice()";
    return lifted ? `${value}.as_ref().map(|items| items.${method})` : `${value}.${method}`;
  }

  const toRust = (items) => `${items}.${iterator}.map(${convert}).collect::<Vec<_>>()`;
  const converted = lifted ? `${value}.as_ref().map(|items| ${toRust("items")})` : toRust(value);
  return finishRustSequenceArgument(type, value, setup, lifted, converted);
}

function finishRustSequenceArgument(type, value, setup, lifted, converted) {
  if (type.startsWith("Vec")) return converted;
  if (type.startsWith("Box")) return lifted ? `(${converted}).map(Vec::into_boxed_slice)` : `${converted}.into_boxed_slice()`;
  const storage = `${value}_sequence`;
  setup.push(`let ${storage} = ${converted};`);
  return lifted ? `${storage}.as_deref()` : `${storage}.as_slice()`;
}
