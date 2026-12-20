import { get, join, length, mutable, pop, push } from "jayess:array";
import { advance, ahead, current, lexError } from "./lex-input.js";
import { readEscaped } from "./lex-escape.js";

function appendSegment(state, tokens, first, line, column) {
  const parts = mutable([""]);
  while (current(state) !== "`") {
    const char = current(state);
    if (char === "") { lexError(state, "Unterminated template literal"); }
    if (char === "$" && ahead(state, 1) === "{") {
      push(tokens, { kind: first ? "templateHead" : "templateMiddle", text: join(parts, ""), line, column, filename: state.filename });
      advance(state);
      push(tokens, { kind: "symbol", text: "{", line: state.line, column: state.column, filename: state.filename });
      advance(state);
      return true;
    }
    advance(state);
    if (char === "\\") { push(parts, readEscaped(state, true)); }
    else if (char === "\r") {
      if (current(state) === "\n") { advance(state); }
      push(parts, "\n");
    } else { push(parts, char); }
  }
  advance(state);
  push(tokens, { kind: first ? "templateLiteral" : "templateTail", text: join(parts, ""), line, column, filename: state.filename });
  return false;
}

export function beginTemplate(state, tokens, frames) {
  const line = state.line;
  const column = state.column;
  advance(state);
  if (appendSegment(state, tokens, true, line, column)) { push(frames, { depth: 1 }); }
}

export function balanceTemplate(state, tokens, frames, item) {
  const count = length(frames);
  if (count === 0) { return; }
  const frame = get(frames, count - 1);
  if (frame === null) { return; }
  if (item.kind === "end") { lexError(state, "Unterminated template interpolation"); }
  if (item.kind !== "symbol") { return; }
  if (item.text === "{") { frame.depth = frame.depth + 1; }
  if (item.text === "}") {
    if (frame.depth > 1) { frame.depth = frame.depth - 1; }
    else if (!appendSegment(state, tokens, false, state.line, state.column)) { pop(frames); }
  }
}
