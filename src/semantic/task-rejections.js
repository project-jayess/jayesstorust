import { joinTypes, valueAlternatives } from "./value-types.js";

export function nonStringRejection(type) {
  const members = valueAlternatives(type).filter((member) => member !== "string");
  return members.length ? joinTypes(members) : undefined;
}

export function taskRejection(types) {
  const rejections = types.flatMap(valueAlternatives)
    .filter((task) => task?.kind === "asyncTask" && task.rejection !== undefined)
    .map((task) => task.rejection);
  return rejections.length ? joinTypes(rejections) : undefined;
}

export function callbackRejection(callback) {
  const task = taskRejection([callback.result]);
  if (callback.throws === undefined) return task;
  return task === undefined ? callback.throws : joinTypes([callback.throws, task]);
}

export function rejectionReason(rejection) {
  return rejection === undefined ? "string" : joinTypes(["string", rejection]);
}

export function requireStringTaskRejections(type, node, operation, fail) {
  if (taskRejection([type]) !== undefined) fail(node, `${operation} requires tasks with string rejections`);
}
