import { nullable } from "../semantic/value-types.js";

const operation = (name, returnType = "string") =>
  [name, { intrinsic: `os.${name}`, parameterTypes: [], returnType }];

export const osBuiltins = new Map([
  operation("platform"),
  operation("arch"),
  operation("homeDir", nullable("string")),
  operation("tmpDir"),
  operation("hostname", nullable("string")),
  operation("newline"),
]);
