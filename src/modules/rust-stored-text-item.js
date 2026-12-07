import { rustNativeText } from "./rust-native-text-type.js";

export function rustStoredTextItem(type) {
  const inner = /^Option<(.+)>$/u.exec(type)?.[1];
  const text = rustNativeText(inner ?? type);
  if (text?.ownership === "borrowedBuffer") {
    return { buffer: text.buffer, optional: Boolean(inner) };
  }
  if (text?.ownership === "borrowedSlice" && text.family === "cString") {
    return { buffer: text.buffer, optional: Boolean(inner), method: "as_c_str" };
  }
}
