import { arrayType, isNullableType, nullable } from "../semantic/value-types.js";

export function rustOptionInner(type) {
  return /^Option<(.+)>$/u.exec(type)?.[1];
}

export function rustBorrowedOption(type) {
  return /^&(?:'static )?(Option<.+>)$/u.exec(type)?.[1];
}

export function rustOptionLayout(payload) {
  if (payload === undefined) return undefined;
  // The slot keeps Some distinguishable when its payload can already be null.
  const slot = payload === "null" || isNullableType(payload);
  return { slot, type: nullable(slot ? arrayType([payload]) : payload) };
}
