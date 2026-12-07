import { rustConstLength } from "./rust-const-length.js";
import { rustOptionInner } from "./rust-option-type.js";
import { isRustStaticType } from "./rust-static-type.js";
import { rustTypeBoundaries } from "./rust-type-boundaries.js";

const shared = "&'static ";

function arrayOrSliceItem(type, allowSlice) {
  const contents = /^\[(.+)\]$/u.exec(type)?.[1];
  if (!contents) return undefined;
  for (const { 0: token, index } of rustTypeBoundaries(contents)) {
    if (token !== ";") continue;
    if (rustConstLength(contents.slice(index + 1)) === undefined) return undefined;
    return contents.slice(0, index).trim();
  }
  return allowSlice ? contents.trim() : undefined;
}

export function rustIntoIteratorItem(type, readIterator) {
  if (!type) return undefined;
  const iteratorItem = readIterator(type);
  if (iteratorItem !== undefined) return iteratorItem;
  if (!isRustStaticType(type)) return undefined;

  const borrowed = type.startsWith(shared);
  const container = borrowed ? type.slice(shared.length) : type;
  const item = rustOptionInner(container) ?? /^Vec<(.+)>$/u.exec(container)?.[1]
    ?? arrayOrSliceItem(container, borrowed);
  return borrowed && item ? `${shared}${item}` : item;
}
