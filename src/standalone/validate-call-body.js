import { get, length, mutable, pop } from "jayess:array";
import { shapeIds } from "./shape-plan.js";
import { bindShapeFrame, shapeFrames } from "./shape-frames.js";
import { callerMemory } from "./caller-memory.js";
import { enterCallerBody } from "./caller-execution.js";
import { failAt } from "./diagnostic.js";

export function validateCallBodies(plan, layouts, entry) {
  if (entry === "" || length(plan.assignments) === 0) { return; }
  const active = mutable([""]);
  pop(active);
  const context = { plan, layouts, frames: shapeFrames(), active, memory: callerMemory(),
    remaining: 256, steps: 4096, trackFields: true };
  const frame = bindShapeFrame(context.frames, entry, shapeIds(), -1, -1);
  const issue = enterCallerBody(context, entry, frame);
  if (issue.check < 0) { return; }
  const check = get(plan.assignments, issue.check);
  if (check !== null) { failAt(check.filename, check.line, check.column, issue.message); }
}
