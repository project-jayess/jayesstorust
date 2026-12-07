import { nullable, sequenceType } from "../semantic/value-types.js";

export const regexDependency = { name: "regex", alias: "jayess_regex", location: { version: "=1.12.2" } };
const handle = "regexHandle";
const strings = sequenceType("string");
const operation = (name, parameterTypes, returnType) => ({
  intrinsic: `regex.${name}`, parameterTypes, returnType, dependency: regexDependency,
});

export const regexBuiltins = new Map([
  ["create", { ...operation("create", ["string"], handle),
    overloads: new Map([[2, operation("create", ["string", "string"], handle)]]) }],
  ["test", operation("test", [handle, "string"], "boolean")],
  ["exec", operation("exec", [handle, "string"], nullable(strings))],
  ["split", operation("split", [handle, "string"], strings)],
  ["matchAll", operation("matchAll", [handle, "string"], sequenceType(strings))],
  ["replaceFirst", operation("replaceFirst", [handle, "string", "string"], "string")],
  ["replaceAll", operation("replaceAll", [handle, "string", "string"], "string")],
  ["isRegex", { intrinsic: "regex.isRegex", parameterTypes: ["any"], returnType: "boolean" }],
]);
