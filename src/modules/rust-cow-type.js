import { rustNativeTextSlice } from "./rust-native-text-type.js";

export function rustCowContent(type) {
  const content = /^(?:(?:std|alloc)::borrow::)?Cow<(?:(?:'static|'_),)?(.+)>$/u.exec(type)?.[1];
  if (content === "str" || /^\[[^&]+\]$/u.test(content) || rustNativeTextSlice(content)) return content;
}

export function rustCowOwnedType(content) {
  if (content === "str") return "String";
  return rustNativeTextSlice(content)?.buffer ?? `Vec<${content.slice(1, -1)}>`;
}

export function rustBorrowedCow(type) {
  const owned = /^&(?:'static )?(.+)$/u.exec(type)?.[1];
  return owned && rustCowContent(owned) ? owned : undefined;
}
