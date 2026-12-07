import { canAssign, canForgetCallableStorage, isNullableType, sameType } from "./value-types.js";

export function canPassCallableArgument(actual, expected) {
  return sameType(actual, expected) || canForgetCallableStorage(actual, expected)
    || (isNullableType(expected) && canAssign(actual, expected));
}

export function canSeedCallableResult(actual, expected) {
  // Recursive replay can resolve a missing argument type. A known mismatch still fails.
  return actual === undefined || canPassCallableArgument(actual, expected);
}
