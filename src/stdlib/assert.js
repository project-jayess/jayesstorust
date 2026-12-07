import { canAssign, isFunctionType, nullable } from "../semantic/value-types.js";
import { typedIntrinsic } from "./typed-intrinsic.js";

function assertion(name, arity) {
  const operation = (hasMessage) => typedIntrinsic(`assert.${name}`, arity + Number(hasMessage), (types, args, fail) => {
    if (hasMessage && !canAssign(types[arity], nullable("string"))) {
      fail(args[arity], "Assertion message must be a string or null");
    }
    if (name === "throws") {
      if (!isFunctionType(types[0]) || types[0].parameters.length !== 0) {
        fail(args[0], "assert.throws requires a callback with no parameters");
      }
      return "string";
    }
    return "null";
  });
  return [name, { ...operation(false), overloads: new Map([[arity + 1, operation(true)]]) }];
}

export const assertBuiltins = new Map([
  assertion("ok", 1),
  assertion("equal", 2),
  assertion("notEqual", 2),
  assertion("fail", 0),
  assertion("throws", 1),
]);
