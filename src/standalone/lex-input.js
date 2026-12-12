import { split } from "jayess:string";
import { mutable, push, get } from "jayess:array";
import { failAt } from "./diagnostic.js";

export function input(source, filename) {
  const chars = mutable([""]);
  for (const char of split(source, "")) { push(chars, char); }
  return { chars, filename, index: 1, line: 1, column: 1 };
}

export function ahead(state, distance) {
  return get(state.chars, state.index + distance) ?? "";
}

export function current(state) {
  return ahead(state, 0);
}

export function advance(state) {
  const char = current(state);
  state.index = state.index + 1;
  if (char === "\n" || (char === "\r" && current(state) !== "\n")) {
    state.line = state.line + 1;
    state.column = 1;
  } else {
    state.column = state.column + 1;
  }
  return char;
}

export function lexError(state, message) {
  failAt(state.filename, state.line, state.column, message);
}
