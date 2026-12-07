import { nullable, sequenceType } from "../semantic/value-types.js";

const operation = (name, parameterTypes, returnType) =>
  [name, { intrinsic: `json.${name}`, parameterTypes, returnType }];

const value = "jsonValue";
export const jsonAccessors = [
  operation("parse", ["string"], value),
  operation("kind", [value], "string"),
  operation("get", [value, "string"], nullable(value)),
  operation("at", [value, "number"], nullable(value)),
  operation("keys", [value], sequenceType("string")),
  operation("items", [value], sequenceType(value)),
  operation("asString", [value], nullable("string")),
  operation("asNumber", [value], nullable("number")),
  operation("asBoolean", [value], nullable("boolean")),
];
