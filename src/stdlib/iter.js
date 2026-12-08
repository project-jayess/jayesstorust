import { requireType } from "../semantic/check-expression.js";
import { iteratorType, joinTypes, nullable, sequenceType } from "../semantic/value-types.js";
import { typedIntrinsic } from "./typed-intrinsic.js";
import { iterCallbacks, iteratorElement } from "./iter-callbacks.js";

function consume(name, arity, result) {
  return [name, typedIntrinsic(`iter.${name}`, arity, (types, args, fail) =>
    result(iteratorElement(types[0], args[0], fail), types, args, fail))];
}

export const iterBuiltins = new Map([
  ...iterCallbacks,
  consume("next", 1, nullable),
  consume("toArray", 1, sequenceType),
  consume("take", 2, (element, types, args, fail) => {
    requireType(types[1], "number", args[1], "Iterator count", fail);
    return sequenceType(element);
  }),
  consume("chain", 2, (left, types, args, fail) => iteratorType(
    joinTypes([left, iteratorElement(types[1], args[1], fail)]), types.every((type) => type.storageSafe === true),
  )),
  ["range", {
    intrinsic: "iter.range", parameterTypes: ["number", "number", "number"],
    returnType: iteratorType("number", true),
  }],
]);
