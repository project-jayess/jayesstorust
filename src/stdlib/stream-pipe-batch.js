import { requireType } from "../semantic/check-expression.js";
import { streamPipePair } from "../semantic/stream-pipe-pair.js";
import { valueAlternatives } from "../semantic/value-types.js";
import { typedIntrinsic } from "./typed-intrinsic.js";

function batch(name, result) {
  const operation = `stream.${name}`;
  return [name, typedIntrinsic(operation, 2, ([list, size], args, fail) => {
    const entries = list?.kind === "array" ? list.fields.map(([, type]) => type)
      : list?.kind === "sequence" ? [list.element] : undefined;
    if (!entries) fail(args[0], `${operation} requires a fixed array or immutable sequence of stream pairs`);
    if (!entries.every((entry) => valueAlternatives(entry).every(streamPipePair))) {
      fail(args[0], `${operation} pairs require a readable 'read' field and a file writer 'write' field`);
    }
    requireType(size, "number", args[1], "Stream chunk size", fail);
    return result;
  })];
}

export const streamPipeBatchBuiltins = [
  batch("pipeAllSync", "null"),
  batch("pipeAll", { kind: "asyncTask", result: "null" }),
];
