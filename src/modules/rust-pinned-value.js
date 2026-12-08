import { rustSharedPointerResult } from "./rust-shared-pointer.js";
import { isMutableRustBytes, rustByteArrayLength } from "./rust-byte-types.js";
import { rustNativeTextSlice } from "./rust-native-text-type.js";

export function rustPinnedValue(type) {
  const match = /^(&(?:'static )?)?(?:::)?(?:(?:std|core)::pin::)?Pin<(.+)>$/u.exec(type);
  if (!match) return undefined;
  const [, reference, pointerType] = match;
  const shared = rustSharedPointerResult(pointerType);
  const boxed = /^(?:::)?(?:(?:std|alloc)::boxed::)?Box<(.+)>$/u.exec(pointerType)?.[1];
  const borrowed = /^&(?:'static )?(mut )?(.+)$/u.exec(pointerType);
  const inner = boxed ?? borrowed?.[2] ?? shared?.inner;
  if (!inner) return undefined;
  if (borrowed?.[1] && !isMutableRustBytes(pointerType) && rustByteArrayLength(pointerType) === undefined) return undefined;
  const unsized = inner === "str" || Boolean(rustNativeTextSlice(inner)) ||
    (inner.startsWith("[") && !/;\s*\d+\]$/u.test(inner));
  return {
    input: boxed ? `Box<${boxed}>` : pointerType,
    output: unsized ? `&${inner}` : inner,
    borrowOutput: !unsized,
    borrowed: Boolean(reference),
    constructor: boxed ? "std::boxed::Box::into_pin" : "std::pin::Pin::new",
    pinned: true,
  };
}
