import { get, length, mutable, push } from "jayess:array";
import { addShape, nodeFor, shapeIds } from "./shape-plan.js";
import { awaitedShape, residentShape } from "./shape-projection.js";

const taskOperations = [
  { target: "runtime::async_resolved", mode: "resolved" },
  { target: "runtime::async_rejected", mode: "rejected" },
  { target: "runtime::async_delay", mode: "value" },
  { target: "runtime::async_all", mode: "all" },
  { target: "runtime::async_allSettled", mode: "settle" },
  { target: "runtime::async_allSettledConcurrent", mode: "concurrent" },
  { target: "runtime::async_any", mode: "single" },
  { target: "runtime::async_race", mode: "single" },
  { target: "runtime::async_finallyDo", mode: "cleanup" },
  { target: "runtime::array_snapshot", mode: "snapshot" },
];

export function taskOperation(target) {
  for (const operation of taskOperations) {
    if (operation.target === target) { return operation.mode; }
  }
  return "";
}

export function residentInputs(plan, inputs) {
  const residents = shapeIds();
  for (const input of inputs) { push(residents, residentShape(plan, input)); }
  return residents;
}

function batchShape(plan, mode, input) {
  const batch = nodeFor(plan, input);
  const result = mode !== "single" && (batch.kind === "array" || batch.kind === "sequence")
    ? addShape(plan, "value", batch.kind) : -1;
  if ((batch.tag === "literal" && batch.kind === "array") || batch.tag === "snapshot") {
    for (const task of batch.children) {
      if (nodeFor(plan, task).kind !== "task") { return addShape(plan, "task", "task", mode, mutable([result])); }
    }
    if (mode === "single" && length(batch.children) === 1) {
      const task = get(batch.children, 0) ?? -1;
      return addShape(plan, "task", "task", mode, mutable([awaitedShape(plan, task), task]));
    }
    if (mode !== "single") {
      const children = mutable([result]);
      for (const task of batch.children) { push(children, task); }
      return addShape(plan, "task", "task", mode, children);
    }
  }
  return addShape(plan, "task", "task", mode, mutable([result]));
}

export function taskOperationShape(plan, mode, inputs) {
  const first = get(inputs, 0) ?? -1;
  if (mode === "snapshot") {
    const source = nodeFor(plan, first);
    if (source.tag === "snapshot") { return first; }
    if (source.tag === "literal" && source.kind === "array") {
      return addShape(plan, "snapshot", "sequence", "", residentInputs(plan, source.children));
    }
    return addShape(plan, "value", "sequence");
  }
  if (mode === "resolved" || mode === "rejected" || mode === "value") {
    const result = mode === "rejected" ? -1 : residentShape(plan, first);
    return addShape(plan, "task", "task", mode, mutable([result]));
  }
  if (mode === "cleanup") {
    const handler = get(inputs, 1) ?? -1;
    const children = mutable([awaitedShape(plan, first)]);
    if (nodeFor(plan, first).kind === "task" && nodeFor(plan, handler).kind === "function") {
      push(children, first);
      push(children, addShape(plan, "task-callback", "", "", mutable([handler])));
    }
    return addShape(plan, "task", "task", mode, children);
  }
  return batchShape(plan, mode, first);
}
