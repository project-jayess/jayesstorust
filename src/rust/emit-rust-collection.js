import { rustBorrowedTextItem } from "../modules/rust-borrowed-text-item.js";
import { emitRustBorrowedTextItem } from "./emit-rust-borrowed-text-item.js";
import { collectRustSequenceRows } from "./emit-rust-sequence-rows.js";
import {
  collectRustTextBuffers, collectRustTextReferences, prepareRustStoredTextSequence,
} from "./emit-rust-stored-text-sequence.js";

function collectionItems(item, prepare) {
  const text = rustBorrowedTextItem(item);
  if (text) return `iter().map(${emitRustBorrowedTextItem(text)})`;
  const itemSetup = [];
  const converted = prepare(item, "entry", itemSetup);
  return `iter().cloned().map(|entry| {
    ${itemSetup.join(" ")}
    let mapped = ${converted};
    mapped
  })`;
}

function collectionType(collection) {
  return `std::collections::${collection.name}<_>`;
}

function collectRustCollection(collection, input, prepare) {
  const items = collectionItems(collection.item, prepare);
  return `${input}.${items}.collect::<${collectionType(collection)}>()`;
}

export function prepareRustBorrowedCollectionRows(collection, value, setup, lifted, optionalRow, prepare) {
  const item = collection.storedText;
  if (!item) {
    return collectRustSequenceRows(value, lifted, optionalRow, (row) => collectRustCollection(collection, row, prepare));
  }
  const storage = `${value}_text_rows`;
  const owned = collectRustSequenceRows(value, lifted, optionalRow, (row) => collectRustTextBuffers(item, row, false, prepare));
  setup.push(`let ${storage} = ${owned};`);
  return collectRustSequenceRows(storage, lifted, optionalRow,
    (row) => collectRustTextReferences(item, row, false, collectionType(collection)));
}

export function prepareRustCollection(collection, value, setup, lifted, prepare) {
  const collect = (input) => collectRustCollection(collection, input, prepare);
  const owned = collection.storedText
    ? prepareRustStoredTextSequence(collection.storedText, value, setup, lifted, prepare, collectionType(collection))
    : lifted ? `${value}.as_ref().map(|items| ${collect("items")})` : collect(value);
  if (!collection.borrowed) return owned;
  const storage = `${value}_collection`;
  setup.push(`let ${storage} = ${owned};`);
  return lifted ? `${storage}.as_ref()` : `&${storage}`;
}

export function emitRustCollectionResult(collection, code, borrowed, convert) {
  const shared = borrowed || collection.borrowed;
  const iterator = `(${code}).${shared ? "iter" : "into_iter"}()`;
  const mapped = (items) => `std::rc::Rc::new(${items}.map(|entry|
    ${convert(collection.item, "entry", shared)}).collect::<Vec<_>>())`;
  if (!collection.sort) return mapped(iterator);
  const sort = collection.sort === "descending"
    ? "items.sort_unstable_by(|left, right| right.cmp(left));"
    : "items.sort_unstable();";
  return `{ let mut items = ${iterator}.collect::<Vec<_>>();
    ${sort}
    ${mapped("items.into_iter()")} }`;
}
