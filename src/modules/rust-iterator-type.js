import { rustConcreteIteratorItem } from "./rust-concrete-iterator.js";
import { isRustStaticType } from "./rust-static-type.js";

export function rustIteratorItem(type) {
  const item = declaredIteratorItem(type);
  return item && isRustStaticType(item) ? item : undefined;
}

function declaredIteratorItem(type) {
  const boxed = /^Box<dyn (.+)>$/u.exec(type);
  const opaque = /^impl (.+)$/u.exec(type);
  const signature = boxed?.[1] ?? opaque?.[1];
  if (!signature) return rustConcreteIteratorItem(type, rustIteratorItem);
  const iterator = /^(?:(?:std|core)::iter::)?(?:Iterator|DoubleEndedIterator|ExactSizeIterator|FusedIterator)<Item\s*=\s*(.+)>((?:\s*\+\s*(?:Send|Sync|'static))*)$/u.exec(signature);
  if (!iterator) return undefined;
  const [, item, suffix] = iterator;
  const bounds = suffix.split("+").slice(1).map((bound) => bound.trim());
  if (new Set(bounds).size !== bounds.length || (opaque && !bounds.includes("'static"))) return undefined;
  return item;
}

