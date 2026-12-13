import { advance, current, lexError } from "./lex-input.js";
import { readEscaped } from "./lex-escape.js";
import { mutable, push, join } from "jayess:array";

export function readString(state, quote) {
  advance(state);
  const parts = mutable([""]);
  while (current(state) !== quote) {
    const char = current(state);
    if (char === "" || char === "\r" || char === "\n") {
      lexError(state, "Unterminated string");
    }
    if (char === "\\") {
      advance(state);
      push(parts, readEscaped(state, false));
    } else {
      push(parts, advance(state));
    }
  }
  advance(state);
  return join(parts, "");
}
