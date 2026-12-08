import { canAssign, canForgetStorageSafety, canWidenStorageDepth, isNullableType, sameType, valueAlternatives } from "./value-types.js";
import { hasUnresolvedShape, matchesKnownFields } from "./infer-aggregate-shape.js";

export function canPassCallableArgument(actual, expected) {
  return sameType(actual, expected) || canForgetStorageSafety(actual, expected) || canWidenStorageDepth(actual, expected)
    || (isNullableType(expected) && canAssign(actual, expected));
}

export function canSeedCallableResult(actual, expected) {
  if (actual === undefined || canPassCallableArgument(actual, expected)) return true;
  if (!hasUnresolvedShape(actual)) return false;
  if (!isNullableType(expected)) return matchesKnownFields(actual, expected);
  return valueAlternatives(actual).every((type) =>
    valueAlternatives(expected).some((candidate) => matchesKnownFields(type, candidate)));
}
