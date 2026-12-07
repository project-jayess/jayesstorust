import { sequenceType } from "../semantic/value-types.js";

const operation = (name, returnType) =>
  [name, { intrinsic: `glob.${name}`, parameterTypes: ["string", "string"], returnType }];

export const globBuiltins = new Map([
  operation("matches", "boolean"),
  operation("globSync", sequenceType("string")),
]);
