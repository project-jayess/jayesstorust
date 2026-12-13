import { get, length, mutable, pop, push } from "jayess:array";
import { shapeIds } from "./shape-plan.js";

const emptyFrame = { target: "", inputs: shapeIds(), receiver: -1, parent: -1, index: -1 };

export function shapeFrames() {
  const frames = mutable([emptyFrame]);
  pop(frames);
  return frames;
}

export function bindShapeFrame(frames, target, inputs, receiver, parent) {
  const index = length(frames);
  push(frames, { target, inputs, receiver, parent, index });
  return index;
}

export function lexicalShapeFrame(frames, index, target) {
  var current = index;
  while (current >= 0) {
    const frame = get(frames, current);
    if (frame === null) { break; }
    if (frame.target === target) { return frame; }
    current = frame.parent;
  }
  return emptyFrame;
}
