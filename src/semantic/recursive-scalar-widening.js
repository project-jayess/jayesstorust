import { sameFixedLayout } from "./infer-aggregate-shape.js";
import { storedFields } from "../ast/aggregate-fields.js";
import { isNullableType, isScalarStorage, sameType, valueAlternatives } from "./value-types.js";

export function widensScalarFields(previous, candidate) {
  if (sameType(previous, candidate)) return true;
  if (isScalarStorage(previous) && isScalarStorage(candidate)) {
    const allowed = valueAlternatives(candidate);
    return valueAlternatives(previous).every((type) => allowed.includes(type));
  }
  if (isNullableType(candidate)) {
    return widensScalarFields(isNullableType(previous) ? previous.inner : previous, candidate.inner);
  }
  if (!sameFixedLayout(previous, candidate)) return false;
  const fields = storedFields(candidate);
  return storedFields(previous).every(([, field], index) => widensScalarFields(field, fields[index][1]));
}
