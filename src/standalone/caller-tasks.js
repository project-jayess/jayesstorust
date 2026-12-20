import { mutable, pop, push } from "jayess:array";

export function callerTasks() {
  const tasks = mutable([{ id: -1, state: "" }]);
  pop(tasks);
  return tasks;
}

export function taskStatus(tasks, id) {
  for (const task of tasks) {
    if (task.id === id) { return task.state; }
  }
  return "";
}

export function rememberTask(tasks, id, state) {
  for (const task of tasks) {
    if (task.id === id) { task.state = state; return; }
  }
  push(tasks, { id, state });
}

export function forgetPendingTasks(tasks, except = -1) {
  for (const task of tasks) {
    if (task.state === "pending" && task.id !== except) { task.state = ""; }
  }
}

export function mergeTaskStatus(tasks, left, right) {
  for (const task of tasks) {
    const status = taskStatus(left, task.id);
    task.state = status === taskStatus(right, task.id) ? status : "";
  }
}
