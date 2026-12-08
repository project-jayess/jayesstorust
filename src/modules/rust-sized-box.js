import { rustNativeTextSlice } from "./rust-native-text-type.js";
import { rustSequenceLayout } from "./rust-sequence-type.js";

export function rustSizedBoxInner(type) {
  const inner = /^Box<(.+)>$/u.exec(type)?.[1];
  if (inner === "str" || rustNativeTextSlice(inner) || (inner?.startsWith("[") && rustSequenceLayout(type))) return undefined;
  return inner;
}
