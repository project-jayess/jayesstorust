import { nullable, recordType, sequenceType } from "../semantic/value-types.js";

const operation = (name, parameterTypes, returnType) =>
  [name, { intrinsic: `process.${name}`, parameterTypes, returnType }];

export const processBuiltins = new Map([
  operation("argv", [], sequenceType("string")),
  operation("cwd", [], "string"),
  operation("getEnv", ["string"], nullable("string")),
  operation("hasEnv", ["string"], "boolean"),
  operation("envKeys", [], sequenceType("string")),
  operation("envEntries", [], sequenceType(recordType([["key", "string"], ["value", "string"]]))),
  operation("exit", ["number"], "null"),
]);
