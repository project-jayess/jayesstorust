import { requireType } from "../semantic/check-expression.js";
import { joinTypes, sequenceType } from "../semantic/value-types.js";
import { arrayItems } from "./array-types.js";
import { typedIntrinsic } from "./typed-intrinsic.js";

function copyOperation(name, arity, sourceCount) {
  const operation = `array.${name}`;
  return typedIntrinsic(operation, arity, (types, args, fail) => {
    const items = types.slice(0, sourceCount).flatMap((type, index) =>
      arrayItems(type, args[index], operation, fail));
    for (let index = sourceCount; index < arity; index++) {
      requireType(types[index], "number", args[index], "Array slice bounds", fail);
    }
    return sequenceType(joinTypes(items));
  });
}

export const arrayCopyBuiltins = [
  ["slice", { ...copyOperation("slice", 2, 1), overloads: new Map([[3, copyOperation("slice", 3, 1)]]) }],
  ["concat", copyOperation("concat", 2, 2)],
  ["reverse", copyOperation("reverse", 1, 1)],
];
