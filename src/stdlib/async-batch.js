import { arrayType, joinTypes, nullable, recordType, sequenceType, valueAlternatives } from "../semantic/value-types.js";
import { typedIntrinsic } from "./typed-intrinsic.js";
import { rejectionReason, taskRejection } from "../semantic/task-rejections.js";
import { taskWithStoredValues } from "../semantic/task-storage.js";

function batch(name, wrapResult) {
  const operation = `async.${name}`;
  return [name, typedIntrinsic(operation, 1, ([input], [source], fail) => {
    const outputType = (type, slot) => {
      const tasks = valueAlternatives(type);
      if (tasks.some((task) => task?.kind !== "asyncTask")) {
        fail(source, `${operation} requires async tasks in every slot${slot === undefined ? "" : ` (slot ${slot})`}`);
      }
      return wrapResult(joinTypes(tasks.map((task) => task.result)), taskRejection(tasks));
    };

    const rejection = (types) => name === "all" ? taskRejection(types) : undefined;

    if (input?.kind === "array") {
      const fields = input.fields.map(([slot, type]) => outputType(type, slot));
      const slots = input.fields.map(([, type]) => type);
      return taskWithStoredValues(arrayType(fields), rejection(slots), slots);
    }
    if (input?.kind === "sequence") {
      return taskWithStoredValues(sequenceType(outputType(input.element)), rejection([input.element]), [input]);
    }
    fail(source, `${operation} requires a fixed array or immutable sequence of async tasks`);
  })];
}

const settled = (result, rejection) => recordType([
  ["status", "string"],
  ["value", nullable(result)],
  ["reason", nullable(rejectionReason(rejection))],
]);

export const asyncBatchBuiltins = [
  batch("all", (result) => result),
  batch("allSettled", settled),
  batch("allSettledConcurrent", settled),
];
