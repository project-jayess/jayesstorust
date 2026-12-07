import { requireType } from "../semantic/check-expression.js";
import { isScalarStorage, sequenceType } from "../semantic/value-types.js";
import { acceptsArrayCallback, arrayElement, checkArrayCallback } from "./array-types.js";
import { typedIntrinsic } from "./typed-intrinsic.js";

function scalarElement(operation, source, node, fail) {
  const element = arrayElement(source, node, operation, fail);
  if (!isScalarStorage(element)) fail(node, `${operation} requires string, number, boolean, or null elements`);
  return element;
}

function join(arity) {
  return typedIntrinsic("array.join", arity, ([source, separator], args, fail) => {
    scalarElement("array.join", source, args[0], fail);
    if (arity === 2) requireType(separator, "string", args[1], "Array separators", fail);
    return "string";
  });
}

const sort = typedIntrinsic("array.sort", 1, ([source], [node], fail) =>
  sequenceType(scalarElement("array.sort", source, node, fail)));

const sortWithComparator = typedIntrinsic("array.sort", 2, ([source, callback], args, fail) => {
  const element = arrayElement(source, args[0], "array.sort", fail);
  if (!acceptsArrayCallback(callback, [element, element])) {
    fail(args[1], "array.sort requires a comparator accepting array elements");
  }
  requireType(callback.result, "number", args[1], "Array sort comparators", fail);
  return sequenceType(element);
});

export const arrayOrderingBuiltins = [
  ["join", { ...join(1), overloads: new Map([[2, join(2)]]) }],
  ["sort", { ...sort, overloads: new Map([[2, {
    ...sortWithComparator,
    checkArguments([source, callback], check, fail) {
      const input = check(source);
      const element = arrayElement(input, source, "array.sort", fail);
      return [input, checkArrayCallback(check, callback, [element, element])];
    },
  }]]) }],
];
