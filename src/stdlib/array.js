import { requireType } from "../semantic/check-expression.js";
import { isAcyclicContainerValue } from "../semantic/container-value-types.js";
import { canAssign, joinTypes, nullable, sequenceType } from "../semantic/value-types.js";
import { typedIntrinsic } from "./typed-intrinsic.js";
import { arraySearchBuiltins } from "./array-search.js";
import { arrayCopyBuiltins } from "./array-copies.js";
import { arrayCallbackBuiltins } from "./array-callbacks.js";
import { arrayOrderingBuiltins } from "./array-ordering.js";

function operation(name, arity, result) {
  return typedIntrinsic(`array.${name}`, arity, result);
}

function element(types, args, fail) {
  if (types[0]?.kind !== "vector") fail(args[0], "Expected a resizable array");
  return types[0].element;
}

function write(types, args, fail) {
  const target = resizableElement(types, args, fail);
  const index = types.length - 1;
  if (!canAssign(types[index], target)) requireType(types[index], target, args[index], "Resizable array writes", fail);
}

function resizableElement(types, args, fail) {
  if (types[0]?.restMinimum !== undefined) fail(args[0], "Rest arrays do not support changing their length");
  return element(types, args, fail);
}

export const arrayBuiltins = new Map([
  ...arraySearchBuiltins,
  ...arrayCopyBuiltins,
  ...arrayCallbackBuiltins,
  ...arrayOrderingBuiltins,
  ["isArray", { intrinsic: "array.isArray", parameterTypes: ["any"], returnType: "boolean" }],
  ["isSequence", operation("isSequence", 2, ([, example], [, arg], fail) => {
    if (example?.kind !== "sequence") fail(arg, "array.isSequence requires an immutable sequence example");
    return "boolean";
  })],
  ["mutable", operation("mutable", 1, ([source], [arg], fail) => {
    if (source.restMinimum !== undefined) return { kind: "vector", element: source.element };
    if (source?.kind !== "array" || source.fields.length === 0 || !source.fields.every(([, type]) => isAcyclicContainerValue(type))) {
      fail(arg, "array.mutable requires a nonempty array of values safe for acyclic storage");
    }
    return { kind: "vector", element: joinTypes(source.fields.map(([, type]) => type)) };
  })],
  ["length", operation("length", 1, (types, args, fail) => {
    element(types, args, fail);
    return "number";
  })],
  ["push", operation("push", 2, (types, args, fail) => {
    write(types, args, fail);
    return "number";
  })],
  ["pop", operation("pop", 1, (types, args, fail) => nullable(resizableElement(types, args, fail)))],
  ["snapshot", operation("snapshot", 1, (types, args, fail) => sequenceType(element(types, args, fail)))],
  ["get", operation("get", 2, (types, args, fail) => {
    requireType(types[1], "number", args[1], "Array indices", fail);
    return nullable(element(types, args, fail));
  })],
  ["resize", operation("resize", 3, (types, args, fail) => {
    requireType(types[1], "number", args[1], "Array lengths", fail);
    write(types, args, fail);
    return "null";
  })],
]);
