import { emitRustTextBuffer } from "./emit-rust-stored-text.js";

export function storeRustDictionaryEntries(dictionary, value, prepare) {
  const entries = `${value}.borrow()`;
  const { storedKey, storedValue } = dictionary;
  if (!storedKey && !storedValue) return entries;
  // Snapshot both columns together so map iteration retains the original pairs.
  const key = storedKey ? emitRustTextBuffer(storedKey, "key", prepare) : "key.clone()";
  const entry = storedValue ? emitRustTextBuffer(storedValue, "entry", prepare) : "entry.clone()";
  return `${entries}.iter().map(|(key, entry)| (${key}, ${entry})).collect::<Vec<_>>()`;
}
