import { rustCollectionArguments } from "./rust-collection-arguments.js";
import { rustSharedPointer } from "./rust-shared-pointer.js";
import { rustCowContent } from "./rust-cow-type.js";
import { rustBorrowedTextItem } from "./rust-borrowed-text-item.js";
import { rustNativeText, rustNativeTextSlice } from "./rust-native-text-type.js";
import { rustStoredTextItem } from "./rust-stored-text-item.js";

function dictionaryKey(type) {
  const key = /^(?:std|alloc)::string::String$/u.test(type) ? "String" : type;
  const borrowed = rustBorrowedTextItem(key);
  if (borrowed && !borrowed.optional) return { key, borrowedKey: borrowed };
  const stored = rustStoredTextItem(key);
  if (stored && !stored.optional) return { key, storedKey: stored };
  const ownership = rustNativeText(key)?.ownership;
  if (key === "String" || key === "Box<str>" || ownership === "ownedBuffer" || ownership === "boxedSlice") return { key };
  const cow = rustCowContent(key);
  if (cow === "str" || rustNativeTextSlice(cow)) return { key };
  const pointer = rustSharedPointer(key);
  if (pointer && !pointer.borrowed &&
      (pointer.inner === "str" || rustNativeText(pointer.input)?.ownership === "ownedBuffer")) return { key };
}

export function rustDictionary(type) {
  const match = /^(&(?:'static )?)?(?:std::collections::)?(BTreeMap|HashMap)<(.+)>$/u.exec(type);
  if (!match) return undefined;
  const fields = rustCollectionArguments(match[3], 2, match[2] === "HashMap");
  if (!fields) return undefined;
  const [key, value] = fields;
  const borrowedValue = rustBorrowedTextItem(value);
  const storedValue = rustStoredTextItem(value);
  if (value.includes("&") && !borrowedValue && !storedValue) return undefined;
  const layout = dictionaryKey(key);
  if (!layout) return undefined;
  return {
    map: match[2], ...layout, value, borrowed: Boolean(match[1]), borrowedValue,
    storedValue, borrowsEntries: Boolean(layout.borrowedKey || borrowedValue || layout.storedKey || storedValue),
  };
}

export function rustBorrowedMapItem(type) {
  const dictionary = rustDictionary(type);
  return dictionary?.borrowsEntries && !dictionary.borrowed ? dictionary : undefined;
}
