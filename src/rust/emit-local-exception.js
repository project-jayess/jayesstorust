import { convertValue } from "./emit-union.js";
import { rustType } from "./value-types.js";
import { emitCaughtMessage, emitCaughtTypedThrow } from "./emit-typed-throw.js";

export function emitLocalThrow(value, actual, expected) {
  return `crate::jayess_raise_local::<${rustType(expected)}>(${convertValue(value, actual, expected)});`;
}

export function emitCaughtValue({ type, throws }) {
  const message = emitCaughtMessage(type);
  const local = type === "string" ? message : `match payload.downcast::<crate::JayessLocalThrow>() {
    Ok(value) => crate::jayess_take_local::<${rustType(type)}>(value),
    Err(payload) => ${message},
  }`;
  return emitCaughtTypedThrow(throws, type, local);
}
