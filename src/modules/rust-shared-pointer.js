import { rustNativeTextSlice } from "./rust-native-text-type.js";

export function rustSharedPointer(type) {
  const shape = rustSharedPointerResult(type);
  if (!shape || /&mut\b/u.test(shape.inner)) return undefined;
  const constructor = shape.unsized ? `${shape.pointer}::<${shape.inner}>::from` : `${shape.pointer}::new`;
  return { ...shape, constructor };
}

export function rustSharedPointerResult(type) {
  const match = /^(&(?:'static )?)?(?:(?:std::rc|alloc::rc)::)?(Rc)<(.+)>$/u.exec(type)
    ?? /^(&(?:'static )?)?(?:(?:std::sync|alloc::sync)::)?(Arc)<(.+)>$/u.exec(type);
  if (!match) return undefined;
  const [, reference, name, inner] = match;
  const borrowed = Boolean(reference);
  const pointer = name === "Rc" ? "std::rc::Rc" : "std::sync::Arc";
  if (inner === "str") return { pointer, inner, borrowed, input: "String", output: "&str", unsized: true };
  const text = rustNativeTextSlice(inner);
  if (text) return { pointer, inner, borrowed, input: text.buffer, output: `&${inner}`, unsized: true };
  if (inner.startsWith("[") && !/;\s*\d+\]$/u.test(inner)) {
    return { pointer, inner, borrowed, input: `Box<${inner}>`, output: `&${inner}`, unsized: true };
  }
  return { pointer, inner, borrowed, input: inner, output: inner, unsized: false };
}

