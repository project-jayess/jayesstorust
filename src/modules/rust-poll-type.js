import { arrayType, nullable } from "../semantic/value-types.js";
import { splitRustTypeList } from "./rust-tuple-types.js";

export function rustPoll(type) {
  const match = /^(&(?:'static )?)?(?:::)?(?:core|std)::task::Poll<(.+)>$/u.exec(type);
  const items = match && splitRustTypeList(match[2]);
  return items?.length === 1 ? { inner: items[0], borrowed: Boolean(match[1]) } : undefined;
}

export function rustPollShape(value) {
  return value && nullable(arrayType([value]));
}
