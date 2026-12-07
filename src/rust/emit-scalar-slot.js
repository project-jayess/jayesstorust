import { isNullableType } from "../semantic/value-types.js";

export function emitScalarSlotRead(setup, element) {
  const result = element === "null" ? "let _ = value;" : isNullableType(element) ? "value.flatten()" : "value";
  return `{ ${setup} ${result} }`;
}
