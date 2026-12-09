import { canAssign, isFunctionType, nullable, sequenceType } from "../semantic/value-types.js";
import { synchronousCallbackIntrinsic } from "./typed-intrinsic.js";
import { nativeCallbackContext } from "../semantic/native-callback-projection.js";

const results = {
  map: (_, callback) => sequenceType(callback.result),
  filter: (element) => sequenceType(element),
  forEach: () => "null",
  reduce: (_, __, initial) => initial,
  some: () => "boolean",
  every: () => "boolean",
  find: nullable,
};

export function iteratorElement(type, arg, fail) {
  if (type?.kind !== "iterator") fail(arg, "Iterator helper requires an iterator handle");
  return type.element;
}

function callbackOperation(name, result) {
  const fold = name === "reduce";
  const intrinsic = synchronousCallbackIntrinsic(`iter.${name}`, fold ? 3 : 2, 1, ([source, callback, initial], args, fail) => {
    const element = iteratorElement(source, args[0], fail);
    const parameters = fold ? [initial, element] : [element];
    if (!isFunctionType(callback) || callback.parameters.length !== parameters.length ||
        !parameters.every((type, index) => canAssign(type, callback.parameters[index]))) {
      fail(args[1], `iter.${name} requires a callback accepting ${fold ? "the accumulator and an iterator element" : "an iterator element"}`);
    }
    if (fold && !canAssign(callback.result, initial)) fail(args[1], "iter.reduce callback must return the accumulator type");
    return result(element, callback, initial);
  });
  return [name, {
    ...intrinsic,
    checkArguments([source, callback, initial], check, fail) {
      const iterator = check(source);
      const element = iteratorElement(iterator, source, fail);
      const parameters = fold ? [check(initial), element] : [element];
      const callable = check(callback, nativeCallbackContext(parameters));
      return fold ? [iterator, callable, parameters[0]] : [iterator, callable];
    },
  }];
}

export const iterCallbacks = Object.entries(results).map(([name, result]) => callbackOperation(name, result));
