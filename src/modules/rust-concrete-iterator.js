import { splitRustTypeList } from "./rust-tuple-types.js";
import { rustBorrowedIteratorItem } from "./rust-borrowed-iterator.js";
import { isRustCopyValue } from "./rust-copy-value.js";
import { rustCollectionIteratorItem } from "./rust-collection-iterator.js";
import { rustConstLength } from "./rust-const-length.js";
import { isRustPrimitiveInteger } from "./rust-number-types.js";
import { rustIteratorCallbackItem } from "./rust-iterator-callback.js";
import { rustIntoIteratorItem } from "./rust-into-iterator-type.js";
import { isRustStaticType } from "./rust-static-type.js";

const iteratorArities = new Map([
  ["std::vec::IntoIter", 1], ["alloc::vec::IntoIter", 1],
  ["std::array::IntoIter", 2], ["core::array::IntoIter", 2],
  ["std::option::IntoIter", 1], ["core::option::IntoIter", 1],
  ["std::result::IntoIter", 1], ["core::result::IntoIter", 1],
  ["std::iter::Once", 1], ["core::iter::Once", 1],
  ["std::iter::Empty", 1], ["core::iter::Empty", 1],
]);

const iteratorAdapters = new Map([
  ["Cloned", { arity: 1, item: referencedItem }],
  ["Copied", { arity: 1, item: (item) => {
    const value = referencedItem(item);
    return value && (isRustCopyValue(value) || value.startsWith("&'static ")) ? value : undefined;
  } }],
  ["Chain", { arity: 2, item: (left, right) => left === right ? left : undefined }],
  ["Zip", { arity: 2, item: (left, right) => `(${left},${right})` }],
  ["Enumerate", { arity: 1, item: (item) => `(usize,${item})` }],
  ...["Fuse", "Peekable", "Rev", "Skip", "StepBy", "Take"].map((name) =>
    [name, { arity: 1, item: (item) => item }]),
]);

function referencedItem(item) {
  return /^&'static (.+)$/u.exec(item)?.[1];
}

export function rustConcreteIteratorItem(type, readIterator) {
  const match = /^((?:\w+::){2,3}\w+)<(.+)>$/u.exec(type);
  if (!match) return undefined;
  const name = match[1];
  const arity = iteratorArities.get(name);
  const fields = splitRustTypeList(match[2]);
  if (!fields) return undefined;
  if (!arity) {
    const item = rangeItem(name, fields) ?? rustBorrowedIteratorItem(name, fields) ??
      rustCollectionIteratorItem(name, fields);
    // A collection iterator can retain type arguments it never yields.
    if (item !== undefined) return fields.every(isRustStaticType) ? item : undefined;
    return adapterItem(name, fields, readIterator);
  }
  if (fields.length !== arity || !fields.every(isRustStaticType)) return undefined;
  if (arity === 2 && rustConstLength(fields[1]) === undefined) return undefined;
  return fields[0];
}

function rangeItem(name, fields) {
  if (!/^(?:std|core)::ops::(?:Range|RangeInclusive|RangeFrom)$/u.test(name) || fields?.length !== 1) return undefined;
  const [item] = fields;
  return item === "char" || isRustPrimitiveInteger(item) ? item : undefined;
}

function adapterItem(type, fields, readIterator) {
  const name = /^(?:std|core)::iter::(\w+)$/u.exec(type)?.[1];
  if (name === "Flatten" && fields.length === 1) {
    return rustIntoIteratorItem(readIterator(fields[0]), readIterator);
  }
  const adapter = iteratorAdapters.get(name);
  if (!adapter) return rustIteratorCallbackItem(name, fields, readIterator);
  if (fields.length !== adapter.arity) return undefined;
  const items = fields.map(readIterator);
  return items.includes(undefined) ? undefined : adapter.item(...items);
}
