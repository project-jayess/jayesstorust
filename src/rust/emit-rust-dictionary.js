import { emitRustBorrowedTextEntry } from "./emit-rust-borrowed-text-item.js";
import { emitRustTextReference } from "./emit-rust-stored-text.js";
import { storeRustDictionaryEntries } from "./emit-rust-map-storage.js";

export function collectRustDictionaryEntries(dictionary, entries, prepare) {
  const entrySetup = [];
  const { borrowedKey, borrowedValue, storedKey, storedValue } = dictionary;
  const key = dictionaryEntry(dictionary.key, "key", borrowedKey, storedKey, entrySetup, prepare);
  const converted = dictionaryEntry(dictionary.value, "entry", borrowedValue, storedValue, entrySetup, prepare);
  return `${entries}.iter().map(|(key, entry)| {
    ${entrySetup.join(" ")}
    let mapped = ${converted};
    (${key}, mapped)
  }).collect::<std::collections::${dictionary.map}<_, _>>()`;
}

function dictionaryEntry(type, name, borrowed, stored, setup, prepare) {
  if (stored) return emitRustTextReference(stored, name);
  if (borrowed) return emitRustBorrowedTextEntry(borrowed, name);
  setup.push(`let ${name} = ${name}.clone();`);
  return prepare(type, name, setup);
}

export function prepareRustDictionary(dictionary, value, setup, lifted, prepare) {
  const collect = (entries) => collectRustDictionaryEntries(dictionary, entries, prepare);
  const owned = dictionary.borrowsEntries
    ? collectBorrowedEntries(dictionary, value, setup, lifted, collect, prepare)
    : lifted ? `${value}.as_ref().map(|dictionary| ${collect("dictionary.borrow()")})` : collect(`${value}.borrow()`);
  if (!dictionary.borrowed) return owned;
  const storage = `${value}_dictionary`;
  setup.push(`let ${storage} = ${owned};`);
  return lifted ? `${storage}.as_ref()` : `&${storage}`;
}

function collectBorrowedEntries(dictionary, value, setup, lifted, collect, prepare) {
  // Keep entry storage borrowed until the native call and result copying end.
  const storage = `${value}_entries`;
  const store = (source) => storeRustDictionaryEntries(dictionary, source, prepare);
  const borrow = lifted ? `${value}.as_ref().map(|dictionary| ${store("dictionary")})` : store(value);
  setup.push(`let ${storage} = ${borrow};`);
  return lifted ? `${storage}.as_ref().map(|entries| ${collect("entries")})` : collect(storage);
}

export function emitRustDictionaryResult(dictionary, code, borrowed, convert) {
  const shared = borrowed || dictionary.borrowed;
  const value = convert(dictionary.value, "entry", shared);
  const method = shared ? "iter" : "into_iter";
  const key = convert(dictionary.key, "key", shared);
  return `std::rc::Rc::new(std::cell::RefCell::new((${code}).${method}().map(|(key, entry)|
    (${key}, ${value})).collect::<std::collections::BTreeMap<_, _>>()))`;
}
