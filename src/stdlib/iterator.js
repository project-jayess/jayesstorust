import { joinTypes, nullable, recordType } from "../semantic/value-types.js";
import { isCompletionExample } from "../semantic/completion-values.js";
import { typedIntrinsic } from "./typed-intrinsic.js";

function completion(arity) {
  return typedIntrinsic("iterator.completion", arity, ([iterator, shape], args, fail) => {
    if (iterator?.kind !== "iterator") fail(args[0], "iterator.completion requires an iterator handle");
    if (arity === 2 && !isCompletionExample(shape)) {
      fail(args[1], "iterator.completion requires a supported container or native handle, scalar, callable with safe captures, cycle-safe async task, or cycle-safe iterator as its shape example");
    }
    return recordType([["done", "boolean"], ["value", arity === 1
      ? joinTypes(["null", "boolean", "number", "string", "bytes"]) : nullable(shape)]]);
  });
}

export const iteratorBuiltins = new Map([
  ["next", typedIntrinsic("iterator.next", 1, ([iterator], [node], fail) => {
    if (iterator?.kind !== "iterator") fail(node, "iterator.next requires an iterator handle");
    return recordType([["done", "boolean"], ["value", nullable(iterator.element)]]);
  })],
  ["completion", { ...completion(1), overloads: new Map([[2, completion(2)]]) }],
]);
