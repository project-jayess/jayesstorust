import { length, mutable, pop, push } from "jayess:array";

function captureScope(start) {
  const bindings = mutable([{ target: "", writable: false }]);
  pop(bindings);
  return { start, bindings };
}

export function captureStack() {
  const stack = mutable([captureScope(0)]);
  pop(stack);
  return stack;
}

export function openCapture(state) {
  const frame = captureScope(length(state.locals));
  push(state.captures, frame);
  state.depth = state.depth + 1;
}

export function closeCapture(state) {
  const frame = pop(state.captures);
  if (frame === null) { throw "Missing arrow capture scope"; }
  while (length(state.locals) > frame.start) { pop(state.locals); }
  state.depth = state.depth - 1;
  return frame.bindings;
}

function recordBinding(bindings, target, writable) {
  for (const existing of bindings) { if (existing.target === target) { return; } }
  push(bindings, { target, writable });
}

export function captureBinding(state, symbol, index) {
  for (const frame of state.captures) {
    if (index < frame.start) {
      recordBinding(frame.bindings, symbol.target, symbol.mutable);
    }
  }
}
