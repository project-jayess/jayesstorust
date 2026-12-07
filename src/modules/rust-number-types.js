const exactIntegerTypes = new Set(["i8", "u8", "i16", "u16", "i32", "u32"]);
const wideIntegerTypes = new Set(["i64", "u64", "i128", "u128", "isize", "usize"]);

export function rustIntegerWrapper(type) {
  const generic = /^(?:(?:std|core)::num::)?(NonZero|Wrapping|Saturating)<([iu](?:8|16|32|64|128|size))>$/u.exec(type);
  if (generic) return { name: generic[1], integer: generic[2] };
  const alias = /^(?:(?:std|core)::num::)?NonZero([IU](?:8|16|32|64|128|size))$/u.exec(type)?.[1];
  return alias && { name: "NonZero", integer: alias.toLowerCase() };
}

export function isRustConvertedNumber(type) {
  return type === "f32" || isRustPrimitiveInteger(type) || Boolean(rustIntegerWrapper(type));
}

export function isRustPrimitiveInteger(type) {
  return exactIntegerTypes.has(type) || isRustWideInteger(type);
}

export function isRustWideInteger(type) {
  return wideIntegerTypes.has(type);
}
