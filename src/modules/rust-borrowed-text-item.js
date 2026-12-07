import { rustNativeText } from "./rust-native-text-type.js";

export function rustBorrowedTextItem(type) {
  const inner = /^Option<(.+)>$/u.exec(type)?.[1];
  const scalar = inner ?? type;
  if (/^&(?:'static )?str$/u.test(scalar)) return { optional: Boolean(inner) };
  const text = rustNativeText(scalar);
  if (text?.ownership === "borrowedSlice" && text.family !== "cString") {
    return { optional: Boolean(inner), slice: text.slice };
  }
}
