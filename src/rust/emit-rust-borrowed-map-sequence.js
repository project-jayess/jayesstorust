import { collectRustDictionaryEntries } from "./emit-rust-dictionary.js";
import { collectRustSequenceRows } from "./emit-rust-sequence-rows.js";
import { storeRustDictionaryEntries } from "./emit-rust-map-storage.js";

export function prepareBorrowedMapSequence(dictionary, value, setup, lifted, optionalRow, prepare) {
  // Keep guards or converted buffers alive outside the row conversion.
  const name = `${value}_row_storage`;
  const borrowed = collectRustSequenceRows(value, lifted, optionalRow, (row) => storeRustDictionaryEntries(dictionary, row, prepare));
  setup.push(`let ${name} = ${borrowed};`);

  return collectRustSequenceRows(name, lifted, optionalRow, (row) => collectRustDictionaryEntries(dictionary, row, prepare));
}
