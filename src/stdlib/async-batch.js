import { arrayType, joinTypes, nullable, recordType, sequenceType, valueAlternatives } from "../semantic/value-types.js";
import { typedIntrinsic } from "./typed-intrinsic.js";

function batch(name, wrapResult) {
  const operation = `async.${name}`;
  return [name, typedIntrinsic(operation, 1, ([input], [source], fail) => {
    const outputType = (type, slot) => {
      const tasks = valueAlternatives(type);
      if (tasks.some((task) => task?.kind !== "asyncTask")) {
        fail(source, `${operation} requires async tasks in every slot${slot === undefined ? "" : ` (slot ${slot})`}`);
      }
      return wrapResult(joinTypes(tasks.map((task) => task.result)));
    };

    if (input?.kind === "array") {
      return { kind: "asyncTask", result: arrayType(input.fields.map(([slot, type]) => outputType(type, slot))) };
    }
    if (input?.kind === "sequence") {
      return { kind: "asyncTask", result: sequenceType(outputType(input.element)) };
    }
    fail(source, `${operation} requires a fixed array or immutable sequence of async tasks`);
  })];
}

export const asyncBatchBuiltins = [
  batch("all", (result) => result),
  batch("allSettled", (result) => recordType([
    ["status", "string"],
    ["value", nullable(result)],
    ["reason", nullable("string")],
  ])),
];
