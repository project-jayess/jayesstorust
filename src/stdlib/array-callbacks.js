import { canAssign, nullable, sequenceType } from "../semantic/value-types.js";
import { acceptsArrayCallback, arrayElement, checkArrayCallback } from "./array-types.js";
import { synchronousCallbackIntrinsic } from "./typed-intrinsic.js";

const results = {
  map: (_, callback) => sequenceType(callback.result),
  filter: sequenceType,
  reduce: (_, __, initial) => initial,
  find: nullable,
  findIndex: () => "number",
  some: () => "boolean",
  every: () => "boolean",
};

function callbackOperation(name, result) {
  const operation = `array.${name}`;
  const fold = name === "reduce";
  const available = (source, element, initial) => fold ? [initial, element, "number", source]
    : [element, "number", source];
  const elementType = (source, node, fail) => arrayElement(source, node, operation, fail);
  const intrinsic = synchronousCallbackIntrinsic(operation, fold ? 3 : 2, 1, ([source, callback, initial], args, fail) => {
    const element = elementType(source, args[0], fail);
    const types = available(source, element, initial);
    if (!acceptsArrayCallback(callback, types)) {
      fail(args[1], `${operation} requires a callback accepting a compatible prefix of ${fold ? "(accumulator, value, index, items)" : "(value, index, items)"}`);
    }
    if (fold && !canAssign(callback.result, initial)) fail(args[1], `${operation} callback must return the accumulator type`);
    return result(element, callback, initial);
  });
  return [name, {
    ...intrinsic,
    checkArguments([source, callback, initial], check, fail) {
      const input = check(source);
      const element = elementType(input, source, fail);
      const accumulator = fold ? check(initial) : undefined;
      const callable = checkArrayCallback(check, callback, available(input, element, accumulator));
      return fold ? [input, callable, accumulator] : [input, callable];
    },
  }];
}

export const arrayCallbackBuiltins = Object.entries(results).map(([name, result]) => callbackOperation(name, result));
