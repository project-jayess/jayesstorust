import { rustCowOwnedType } from "../modules/rust-cow-type.js";
import { rustNativeTextSlice } from "../modules/rust-native-text-type.js";

export function emitRustCowArgument(content, value, setup, lifted, prepare) {
  const owned = prepare(rustCowOwnedType(content), value, setup, lifted);
  return lifted ? `(${owned}).map(std::borrow::Cow::Owned)`
    : `{ let owned = ${owned}; std::borrow::Cow::Owned(owned) }`;
}

export function emitRustCowResult(content, code, convert) {
  const text = rustNativeTextSlice(content);
  const type = text ? `: &${text.slice}` : "";
  return `{ let cow = ${code}; let contents${type} = cow.as_ref(); ${convert(`&${content}`, "contents")} }`;
}
