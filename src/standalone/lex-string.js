import { advance, current, ahead, lexError } from "./lex-input.js";
import { mutable, push, join } from "jayess:array";

function escaped(state) {
  const char = advance(state);
  if (char === "n") { return "\n"; }
  if (char === "r") { return "\r"; }
  if (char === "t") { return "\t"; }
  if (char === "0") { return "\0"; }
  if (char === "\\" || char === "'" || char === "\"" || char === "`") { return char; }
  lexError(state, "Unsupported string escape");
  return "";
}

export function readString(state, quote) {
  advance(state);
  const parts = mutable([""]);
  while (current(state) !== quote) {
    const char = current(state);
    if (char === "" || (quote !== "`" && (char === "\r" || char === "\n"))) {
      lexError(state, "Unterminated string");
    }
    if (quote === "`" && char === "$" && ahead(state, 1) === "{") {
      lexError(state, "Template interpolation is outside the standalone compiler core");
    }
    if (char === "\\") {
      advance(state);
      push(parts, escaped(state));
    } else {
      push(parts, advance(state));
    }
  }
  advance(state);
  return join(parts, "");
}
