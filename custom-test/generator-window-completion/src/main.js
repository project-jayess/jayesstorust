import * as window from "jayess:window";
import { print } from "jayess:console";
import { completion, next } from "jayess:iterator";

function* finish(view) {
  try {
    return view;
  } finally {
    yield 1;
    window.requestClose(view);
  }
}

function main() {
  const view = window.create({ title: "Generator completion", width: 80, height: 40 });
  var closed = 0;
  window.addEventListener(view, "close", (event, active) => {
    if (window.shouldClose(active)) { closed++; }
  });
  const iterator = finish(view);
  next(iterator);
  const pending = completion(iterator, view);
  if (pending.done || pending.value !== null || window.shouldClose(view)) { return 1; }
  next(iterator);
  const result = completion(iterator, view);
  const saved = result.value;
  if (!result.done || saved === null || saved !== view || !window.shouldClose(saved)) { return 2; }
  window.dispatchEvents(saved);
  window.close(saved);
  if (closed !== 1) { return 3; }
  print(42);
  return 42;
}
