import { splitRustTypeList } from "./rust-tuple-types.js";

const defaultHashers = new Set([
  "RandomState",
  "std::hash::RandomState",
  "::std::hash::RandomState",
  "std::collections::hash_map::RandomState",
  "::std::collections::hash_map::RandomState",
]);

export function rustCollectionArguments(source, arity, hashBased) {
  const fields = splitRustTypeList(source);
  if (fields?.length === arity) return fields;
  if (hashBased && fields?.length === arity + 1 && defaultHashers.has(fields[arity])) {
    return fields.slice(0, arity);
  }
}
