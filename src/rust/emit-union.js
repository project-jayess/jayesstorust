import { canAssign, canForgetStorageSafety, canWidenAsyncIteratorRejection, canWidenStorageDepth, canWidenTaskRejection, isNullableType, isUnionType, sameType } from "../semantic/value-types.js";

const sameRepresentation = (actual, expected) =>
  sameType(actual, expected) || canForgetStorageSafety(actual, expected) ||
  canWidenStorageDepth(actual, expected) || canWidenTaskRejection(actual, expected) || canWidenAsyncIteratorRejection(actual, expected);

export function inject(index, count, code) {
  let result = index + 1 === count ? code : `Ok(${code})`;
  for (let depth = 0; depth < index; depth++) result = `Err(${result})`;
  return result;
}

export function matchUnion(code, type, binding, visit) {
  const arms = type.members.map((member, index) =>
    `${inject(index, type.members.length, binding)} => ${visit(binding, member)},`);
  return `(match ${code} { ${arms.join(" ")} })`;
}

export function convertValue(code, actual, expected) {
  if (sameRepresentation(actual, expected)) return code;
  if (isNullableType(expected)) {
    if (actual === "null") return `{ let _ = ${code}; None }`;
    if (isNullableType(actual)) {
      const convert = convertValue("_jayess_some", actual.inner, expected.inner);
      return `(${code}).map(|_jayess_some| ${convert})`;
    }
    return `Some(${convertValue(code, actual, expected.inner)})`;
  }
  if (isUnionType(actual)) {
    return matchUnion(code, actual, "_jayess_variant", (binding, type) => convertValue(binding, type, expected));
  }
  if (isUnionType(expected)) {
    const index = expected.members.findIndex((type) => sameRepresentation(actual, type));
    if (index !== -1) return inject(index, expected.members.length, code);
  }
  throw new TypeError("Cannot lower incompatible Jayess value types");
}

export function tryConvertValue(code, actual, expected) {
  if (canAssign(actual, expected)) return `Some(${convertValue(code, actual, expected)})`;
  if (isNullableType(actual)) {
    const present = tryConvertValue("_jayess_present", actual.inner, expected);
    const missing = tryConvertValue("()", "null", expected);
    return `(match ${code} { Some(_jayess_present) => ${present}, None => ${missing} })`;
  }
  if (isUnionType(actual)) {
    return matchUnion(code, actual, "_jayess_alternative", (binding, type) => tryConvertValue(binding, type, expected));
  }
  return `{ let _ = ${code}; None }`;
}
