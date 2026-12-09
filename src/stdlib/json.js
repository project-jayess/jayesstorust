import { isAggregateType, isNullableType, isUnionType, nullable, recordType } from "../semantic/value-types.js";
import { typedIntrinsic } from "./typed-intrinsic.js";
import { jsonAccessors } from "./json-access.js";
import { publicFieldSlots } from "../ast/class-field-slots.js";

export function isJsonValue(type) {
  if (isNullableType(type)) return isJsonValue(type.inner);
  if (isUnionType(type)) return type.members.every(isJsonValue);
  if (isAggregateType(type)) return publicFieldSlots(type).every(({ type }) => isJsonValue(type));
  if (["sequence", "vector", "dictionary"].includes(type?.kind)) return isJsonValue(type.element);
  return ["null", "boolean", "string", "number", "jsonValue"].includes(type);
}

function serialization(name, arity) {
  return typedIntrinsic(`json.${name}`, arity, ([value, indent], args, fail) => {
    if (!isJsonValue(value)) fail(args[0], `json.${name} requires a JSON-compatible value`);
    if (arity === 2 && indent !== "number") fail(args[1], "JSON indentation requires a number");
    return "string";
  });
}

export const jsonBuiltins = new Map([
  ...jsonAccessors,
  ["isJsonValue", { intrinsic: "json.isJsonValue", parameterTypes: ["any"], returnType: "boolean" }],
  ["validate", { intrinsic: "json.validate", parameterTypes: ["string"], returnType: nullable(recordType([
    ["message", "string"], ["line", "number"], ["column", "number"],
  ])) }],
  ["isJsonText", { intrinsic: "json.isJsonText", parameterTypes: ["string"], returnType: "boolean" }],
  ["stringify", serialization("stringify", 1)],
  ["stringifyPretty", {
    ...serialization("stringifyPretty", 1),
    overloads: new Map([[2, serialization("stringifyPretty", 2)]]),
  }],
]);
