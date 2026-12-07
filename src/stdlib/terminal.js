import { nullable, recordType } from "../semantic/value-types.js";

const operation = (name, parameterTypes, returnType = "string") =>
  [name, { intrinsic: `terminal.${name}`, parameterTypes, returnType }];

export const terminalBuiltins = new Map([
  operation("ansi", ["string"]),
  operation("stripAnsi", ["string"]),
  operation("cursorTo", ["number", "number"]),
  operation("clearScreen", []),
  operation("clearLine", []),
  operation("size", [], nullable(recordType([["columns", "number"], ["rows", "number"]]))),
]);
