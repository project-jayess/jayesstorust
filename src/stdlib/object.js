import { requireType } from "../semantic/check-expression.js";
import { isAcyclicContainerValue } from "../semantic/container-value-types.js";
import { canAssign, joinTypes, nullable } from "../semantic/value-types.js";
import { typedIntrinsic } from "./typed-intrinsic.js";
import { objectEnumerationBuiltins } from "./object-enumeration.js";
import { objectFromEntries } from "./object-from-entries.js";
import { objectAssign } from "./object-assign.js";

const operation = (name, arity, result) => typedIntrinsic(`object.${name}`, arity, result);

function fieldType(types, args, fail) {
  if (types[0]?.kind !== "dictionary") fail(args[0], "Expected a mutable object");
  requireType(types[1], "string", args[1], "Object keys", fail);
  return types[0].element;
}

export const objectBuiltins = new Map([
  ...objectEnumerationBuiltins,
  ["fromEntries", objectFromEntries],
  ["assign", objectAssign],
  ["isStringDictionary", { intrinsic: "object.isStringDictionary", parameterTypes: ["any"], returnType: "boolean" }],
  ["isDictionary", operation("isDictionary", 2, ([, example], [, arg], fail) => {
    if (example?.kind !== "dictionary") fail(arg, "object.isDictionary requires a mutable object example");
    return "boolean";
  })],
  ["mutable", operation("mutable", 1, ([source], [arg], fail) => {
    if (source?.kind !== "record" || source.sparse || !source.fields.length ||
        !source.fields.every(([, type]) => isAcyclicContainerValue(type))) {
      fail(arg, "object.mutable requires a nonempty fixed object of values safe for acyclic storage");
    }
    return { kind: "dictionary", element: joinTypes(source.fields.map(([, type]) => type)) };
  })],
  ["get", operation("get", 2, (types, args, fail) => nullable(fieldType(types, args, fail)))],
  ["has", operation("has", 2, (types, args, fail) => {
    fieldType(types, args, fail);
    return "boolean";
  })],
  ["set", operation("set", 3, (types, args, fail) => {
    const field = fieldType(types, args, fail);
    if (!canAssign(types[2], field)) requireType(types[2], field, args[2], "Mutable object writes", fail);
    return "null";
  })],
  ["remove", operation("remove", 2, (types, args, fail) => {
    fieldType(types, args, fail);
    return "boolean";
  })],
]);
