import { joinTypes, sequenceType, valueAlternatives } from "../semantic/value-types.js";
import { typedIntrinsic } from "./typed-intrinsic.js";
import { rejectionReason, taskRejection } from "../semantic/task-rejections.js";
import { taskWithStoredValues } from "../semantic/task-storage.js";

function selection(name) {
  const operation = `async.${name}`;
  return typedIntrinsic(operation, 1, ([input], [source], fail) => {
    let types;
    if (input?.kind === "array") types = input.fields.map(([, type]) => type);
    else if (input?.kind === "sequence") types = [input.element];
    else fail(source, `${operation} requires a fixed array or immutable sequence of async tasks`);
    const tasks = types.flatMap(valueAlternatives);
    if (tasks.some((task) => task?.kind !== "asyncTask")) fail(source, `${operation} requires an async task in every slot`);
    if (name === "race" && !tasks.length) fail(source, `${operation} requires at least one task`);
    const rejection = taskRejection(tasks);
    const result = joinTypes(tasks.map((task) => task.result));
    return taskWithStoredValues(result, name === "any" ? sequenceType(rejectionReason(rejection)) : rejection, types);
  });
}

export const asyncSelectionBuiltins = ["race", "any"].map((name) => [name, selection(name)]);
