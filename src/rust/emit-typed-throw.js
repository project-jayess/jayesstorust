import { isNullableType, isUnionType, shapeWithoutStorageSafety, typeName, valueAlternatives } from "../semantic/value-types.js";
import { emitThrow, exceptionPayloadType, taggedException } from "./exception-payload.js";
import { convertValue, matchUnion } from "./emit-union.js";
import { quotedString, rustType } from "./value-types.js";

function shapeKey(type) {
  const layout = type?.kind === "asyncTask" ? { kind: type.kind, result: type.result }
    : shapeWithoutStorageSafety(type);
  return quotedString(JSON.stringify(layout, (_, value) => {
    if (!value || typeof value !== "object" || Array.isArray(value)) return value;
    return Object.fromEntries(Object.keys(value).sort().map((key) => [key, value[key]]));
  }));
}

export function emitTypedThrow(value, type) {
  if (type === "string") return `{ ${emitThrow(value)} }`;
  if (isUnionType(type)) return matchUnion(value, type, "reason", emitTypedThrow);
  if (isNullableType(type)) {
    return `match ${value} { Some(reason) => ${emitTypedThrow("reason", type.inner)},
      None => ${emitTypedThrow("()", "null")} }`;
  }
  return `crate::jayess_throw_typed::<${rustType(type)}>(${shapeKey(type)}, ${quotedString(typeName(type))}, ${value})`;
}

export function emitCaughtMessage(expected) {
  const message = convertValue("std::rc::Rc::<str>::from(message.1)", "string", expected);
  return `match payload.downcast::<${exceptionPayloadType}>() {
    Ok(message) if ${taggedException("message")} => ${message},
    Ok(payload) => std::panic::resume_unwind(payload),
    Err(payload) => std::panic::resume_unwind(payload),
  }`;
}

export function emitCaughtTypedThrow(rejection, expected, fallback = emitCaughtMessage(expected)) {
  if (rejection === undefined) return fallback;
  const branches = valueAlternatives(rejection).map((type) =>
    `${shapeKey(type)} => ${convertValue(`signal.take::<${rustType(type)}>()`, type, expected)},`);
  return `match payload.downcast::<crate::JayessTypedThrow>() {
    Ok(mut signal) => match signal.shape {
      ${branches.join("\n      ")}
      _ => panic!("Invalid Jayess thrown value type"),
    },
    Err(payload) => ${fallback},
  }`;
}
