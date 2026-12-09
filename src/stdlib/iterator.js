import { nullable, recordType, taskType } from "../semantic/value-types.js";
import { defaultCompletionType, isCompletionExample } from "../semantic/completion-values.js";
import { typedIntrinsic } from "./typed-intrinsic.js";
import { receiveIteratorInput } from "./iterator-input.js";

function completion(arity) {
  return typedIntrinsic("iterator.completion", arity, ([iterator, shape], args, fail) => {
    if (iterator?.kind === "asyncIterator") {
      if (arity === 2) fail(args[1], "Async iterator completion has a fixed result type");
      return recordType([["done", "boolean"], ["value", nullable(iterator.result)]]);
    }
    if (iterator?.kind !== "iterator") fail(args[0], "iterator.completion requires an iterator handle");
    if (arity === 2 && !isCompletionExample(shape)) {
      fail(args[1], "iterator.completion requires a supported container or native handle, scalar, callable with safe captures, cycle-safe async task, or cycle-safe iterator as its shape example");
    }
    return recordType([["done", "boolean"], ["value", arity === 1 ? defaultCompletionType : nullable(shape)]]);
  });
}

function next(arity) {
  return typedIntrinsic("iterator.next", arity, ([iterator, input], [node, value], fail) => {
    if (arity === 2 && !isCompletionExample(input)) fail(value, "Iterator sends require a supported value shape");
    if (iterator?.kind === "asyncIterator") {
      const result = recordType([["done", "boolean"], ["value", nullable(iterator.element)]]);
      return taskType(result, iterator.rejection);
    }
    if (iterator?.kind !== "iterator") fail(node, "iterator.next requires an iterator handle");
    return recordType([["done", "boolean"], ["value", nullable(iterator.element)]]);
  });
}

export const iteratorBuiltins = new Map([
  ["next", { ...next(1), overloads: new Map([[2, next(2)]]) }],
  ["receive", receiveIteratorInput],
  ["completion", { ...completion(1), overloads: new Map([[2, completion(2)]]) }],
]);
