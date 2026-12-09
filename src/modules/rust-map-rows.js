import { rustMapType } from "./rust-map-type.js";
import { rustDictionaryKey } from "./rust-dictionary-type.js";
import { isRustOrderedValue } from "./rust-ordered-value.js";

export function rustMapRows(type) {
  const map = rustMapType(type);
  if (!map || rustDictionaryKey(map.key) || !isRustOrderedValue(map.key)) return undefined;
  const row = `(${map.key}, ${map.value})`;
  return { ...map, row, inputSequence: `Vec<${row}>` };
}
