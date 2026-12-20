import { get, mutable } from "jayess:array";
import { addShape, findShapeBinding } from "./shape-plan.js";
import { bindShapeFrame } from "./shape-frames.js";
import { residentInputs, taskOperation, taskOperationShape } from "./task-shapes.js";
import { callerSummary } from "./caller-expression.js";
import { forgetCallerEffects } from "./caller-memory.js";
import { unknownTextChoices } from "./text-choices.js";

export function prepareCallerCall(context, target, inputs, receiver, lexical, cleanup) {
  const plan = context.plan;
  const operation = taskOperation(target);
  if (operation !== "") { return { shape: taskOperationShape(plan, operation, inputs), frame: -1, kind: "" }; }
  const binding = findShapeBinding(plan, target);
  if (binding.target === "") {
    forgetCallerEffects(context.memory);
    return { shape: -1, frame: -1, kind: "" };
  }
  const frame = bindShapeFrame(context.frames, target, residentInputs(plan, inputs), receiver, lexical);
  if (binding.setupEffects) { forgetCallerEffects(context.memory); }
  const kind = binding.kind;
  if (kind === "task" && !cleanup) {
    const result = callerSummary(context, binding.result, frame);
    const shape = addShape(plan, "task", kind, target, mutable([result]), unknownTextChoices, "", frame);
    return { shape, frame: -1, kind };
  }
  if (kind === "iterator" || kind === "asyncIterator") {
    const result = callerSummary(context, binding.result, frame);
    return { shape: addShape(plan, "cursor", kind, "", mutable([result])), frame: -1, kind };
  }
  return { shape: -1, frame, kind };
}

export function capturedTaskFrame(context, task) {
  if (task.index < 0) { return -1; }
  const frame = get(context.frames, task.index);
  return frame !== null && frame.target === task.target ? frame.index : -1;
}
