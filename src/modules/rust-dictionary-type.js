import { rustMapType } from "./rust-map-type.js";
import { rustSharedPointer } from "./rust-shared-pointer.js";
import { rustCowContent } from "./rust-cow-type.js";
import { rustBorrowedTextItem } from "./rust-borrowed-text-item.js";
import { rustNativeText, rustNativeTextSlice } from "./rust-native-text-type.js";
import { rustStoredTextItem } from "./rust-stored-text-item.js";

export function rustDictionaryKey(type) {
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

export function rustDictionaryResult(type) {
  const map = rustMapType(type);
  if (!map) return undefined;
  const layout = rustDictionaryKey(map.key);
  if (!layout) return undefined;
  const { value } = map;
  const borrowedValue = rustBorrowedTextItem(value);
  const storedValue = rustStoredTextItem(value);
  return {
    ...map, ...layout, borrowedValue,
    storedValue, borrowsEntries: Boolean(layout.borrowedKey || borrowedValue || layout.storedKey || storedValue),
  };
}

export function rustDictionary(type) {
  const layout = rustDictionaryResult(type);
  if (!layout || layout.value.includes("&") && !layout.borrowedValue && !layout.storedValue) return undefined;
  return layout;
}

export function rustBorrowedMapItem(type) {
  const dictionary = rustDictionary(type);
  return dictionary?.borrowsEntries && !dictionary.borrowed ? dictionary : undefined;
}
