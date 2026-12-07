import { sequenceType } from "../semantic/value-types.js";
import { stringReplacement } from "./string-replacement.js";

const operation = (name, parameterTypes, returnType = "string") =>
  [name, { intrinsic: `string.${name}`, parameterTypes, returnType }];

function optional(name, parameters, extra) {
  const [, base] = operation(name, parameters);
  const [, extended] = operation(name, [...parameters, extra]);
  return [name, { ...base, overloads: new Map([[parameters.length + 1, extended]]) }];
}

export const stringBuiltins = new Map([
  operation("trim", ["string"]),
  ...["startsWith", "endsWith", "includes"].map((name) => operation(name, ["string", "string"], "boolean")),
  operation("indexOf", ["string", "string"], "number"),
  optional("slice", ["string", "number"], "number"),
  operation("split", ["string", "string"], sequenceType("string")),
  stringReplacement("replaceFirst"),
  stringReplacement("replaceAll"),
  optional("padStart", ["string", "number"], "string"),
  optional("padEnd", ["string", "number"], "string"),
  operation("repeat", ["string", "number"]),
  operation("toLower", ["string"]),
  operation("toUpper", ["string"]),
]);
