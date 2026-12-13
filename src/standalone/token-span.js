import { mutable, push, pop, length, get } from "jayess:array";
import { at, expect, take, fail } from "./cursor.js";

export function skipExpression(state, stop, alternate) {
  const stack = mutable([""]);
  pop(stack);
  while (length(stack) > 0 || (!at(state, stop) && !at(state, alternate))) {
    const item = take(state);
    if (item.kind === "end") { fail(state, "Expected the end of the initializer expression"); }
    if (item.kind === "symbol") {
      if (item.text === "(" || item.text === "{" || item.text === "[") {
        push(stack, item.text === "(" ? ")" : item.text === "{" ? "}" : "]");
      } else if (item.text === ")" || item.text === "}" || item.text === "]") {
        if (get(stack, length(stack) - 1) !== item.text) { fail(state, "Unmatched delimiter in initializer"); }
        pop(stack);
      }
    }
  }
}

export function readBlockStart(state) {
  const offset = state.index;
  expect(state, "{");
  skipExpression(state, "}", "}");
  expect(state, "}");
  return offset;
}
