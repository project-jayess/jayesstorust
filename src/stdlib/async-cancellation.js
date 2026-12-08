import { taskWithStoredValues } from "../semantic/task-storage.js";

const token = "cancellationToken";

function task(name, parameterTypes, result) {
  return [name, { intrinsic: `async.${name}`, parameterTypes, returnType: taskWithStoredValues(result, undefined, parameterTypes) }];
}

export const asyncCancellationBuiltins = [
  task("whenCancelled", [token], "string"),
  task("sleepWithCancellation", ["number", token], "null"),
];
