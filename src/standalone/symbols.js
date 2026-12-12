import { mutable, push, pop, get, length, join } from "jayess:array";
import { fail } from "./cursor.js";
import { rustLocal } from "./rust-text.js";

export function scope(syntax, functions) {
  const locals = mutable([{ name: "", target: "", mutable: false, depth: 0 }]);
  pop(locals);
  return { syntax, functions, locals, depth: 0, loops: 0, next: 0 };
}

export function declare(state, name, writable) {
  for (const entry of state.locals) {
    if (entry.depth === state.depth && entry.name === name) {
      fail(state.syntax, join(["Duplicate binding '", name, "'"], ""));
    }
  }
  const target = rustLocal(state.next);
  state.next = state.next + 1;
  push(state.locals, { name, target, mutable: writable, depth: state.depth });
  return target;
}

export function local(state, name) {
  var index = length(state.locals);
  while (index > 0) {
    index = index - 1;
    const found = get(state.locals, index);
    if (found !== null && found.name === name) { return found; }
  }
  return { name: "", target: "", mutable: false, depth: 0 };
}

export function callable(state, name) {
  if (local(state, name).target !== "") {
    fail(state.syntax, "Only direct calls to named functions are supported");
  }
  for (const entry of state.functions) {
    if (entry.name === name) { return entry; }
  }
  fail(state.syntax, join(["Unknown function '", name, "'"], ""));
  return { name: "", target: "", minimum: 0, maximum: -1 };
}

export function leaveScope(state, count) {
  while (length(state.locals) > count) { pop(state.locals); }
  state.depth = state.depth - 1;
}
