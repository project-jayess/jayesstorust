import { length, mutable, pop, push } from "jayess:array";
import { callerTasks, forgetPendingTasks, mergeTaskStatus, rememberTask } from "./caller-tasks.js";

export function callerMemory() {
  const bindings = mutable([{ frame: -1, id: -1, shape: -1 }]);
  const fields = mutable([{ receiver: -1, name: "", owner: "", shape: -1 }]);
  pop(bindings);
  pop(fields);
  return { bindings, fields, tasks: callerTasks() };
}

export function copyCallerMemory(memory) {
  const copy = callerMemory();
  for (const binding of memory.bindings) { push(copy.bindings, binding); }
  for (const field of memory.fields) { push(copy.fields, { receiver: field.receiver, name: field.name,
    owner: field.owner, shape: field.shape }); }
  for (const task of memory.tasks) { rememberTask(copy.tasks, task.id, task.state); }
  return copy;
}

export function bindCallerValue(memory, frame, id, shape) {
  push(memory.bindings, { frame, id, shape });
}

export function callerBinding(memory, frame, id) {
  for (const binding of memory.bindings) {
    if (binding.frame === frame && binding.id === id) { return binding; }
  }
  return null;
}

export function callerField(memory, receiver, name, owner) {
  for (const field of memory.fields) {
    if (field.receiver === receiver && field.name === name && field.owner === owner) { return field.shape; }
  }
  return -1;
}

export function writeCallerField(memory, receiver, name, owner, shape) {
  for (const field of memory.fields) {
    if (field.receiver === receiver && field.name === name && field.owner === owner) {
      field.shape = shape;
      return;
    }
  }
  push(memory.fields, { receiver, name, owner, shape });
}

export function forgetCallerFields(memory, receiver = -1) {
  if (receiver < 0) {
    while (length(memory.fields) > 0) { pop(memory.fields); }
  } else {
    for (const field of memory.fields) {
      if (field.receiver === receiver) { field.shape = -1; }
    }
  }
}

export function forgetCallerEffects(memory) {
  forgetCallerFields(memory);
  forgetPendingTasks(memory.tasks);
}

export function mergeCallerMemory(memory, left, right) {
  forgetCallerFields(memory);
  for (const field of left.fields) {
    const shape = callerField(right, field.receiver, field.name, field.owner);
    if (shape >= 0 && shape === field.shape) {
      writeCallerField(memory, field.receiver, field.name, field.owner, shape);
    }
  }
  mergeTaskStatus(memory.tasks, left.tasks, right.tasks);
}
