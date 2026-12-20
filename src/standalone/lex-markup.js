import { join, mutable, pop, push } from "jayess:array";
import { includes } from "jayess:string";
import { advance, ahead, current, lexError } from "./lex-input.js";
import { lexFrame } from "./lex-frame.js";

function startsName(char) {
  return char !== "" && includes("abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ_", char);
}

function nameChar(char) {
  return startsName(char) || (char !== "" && includes("0123456789.-", char));
}

export function markupStarts(state, previous) {
  if (current(state) !== "<" || !startsName(ahead(state, 1))) { return false; }
  if (previous === null) { return true; }
  if (previous.kind === "word") {
    return previous.text === "return" || previous.text === "yield" || previous.text === "await" || previous.text === "throw";
  }
  return previous.kind === "symbol" && includes(" ( [ { : ? , = => ! || && ?? ; ", join([" ", previous.text, " "], ""));
}

function whiteSpace(state) {
  const before = state.index;
  var char = current(state);
  while (char !== "" && includes(" \r\n\t", char)) {
    advance(state);
    char = current(state);
  }
  return before !== state.index;
}

function markupName(state) {
  if (!startsName(current(state))) { lexError(state, "Expected a markup name"); }
  const chars = mutable([advance(state)]);
  while (nameChar(current(state))) { push(chars, advance(state)); }
  return join(chars, "");
}

function quotedMarkup(state, quote) {
  advance(state);
  const chars = mutable([""]);
  while (current(state) !== quote) {
    if (current(state) === "") { lexError(state, "Unterminated markup attribute"); }
    push(chars, advance(state));
  }
  advance(state);
  return join(chars, "");
}

function marker(state, tokens, kind, text) {
  push(tokens, { kind, text, line: state.line, column: state.column, filename: state.filename });
}

function markupExpression(state, tokens, frames) {
  marker(state, tokens, "symbol", "{");
  advance(state);
  push(frames, lexFrame("code", "", true));
}

function markupContent(state, tokens, frames, tag) {
  if (current(state) === "<") {
    if (ahead(state, 1) !== "/") { beginMarkup(state, tokens, frames); return; }
    advance(state);
    advance(state);
    if (markupName(state) !== tag) { lexError(state, join(["Expected closing tag '</", tag, ">'"], "")); }
    whiteSpace(state);
    if (current(state) !== ">") { lexError(state, "Expected '>' after closing tag"); }
    marker(state, tokens, "markupClose", tag);
    advance(state);
    pop(frames);
    return;
  }
  if (current(state) === "{") { markupExpression(state, tokens, frames); return; }
  if (current(state) === "") { lexError(state, join(["Expected closing tag '</", tag, ">'"], "")); }
  const text = mutable([""]);
  while (current(state) !== "" && current(state) !== "<" && current(state) !== "{") { push(text, advance(state)); }
  marker(state, tokens, "markupText", join(text, ""));
}

export function beginMarkup(state, tokens, frames) {
  advance(state);
  const tag = markupName(state);
  marker(state, tokens, "markupOpen", tag);
  push(frames, lexFrame("attributes", tag));
}

export function stepMarkup(state, tokens, frames, frame) {
  if (frame.mode === "children") { markupContent(state, tokens, frames, frame.tag); return; }
  const separated = whiteSpace(state);
  if (current(state) === "/" && ahead(state, 1) === ">") {
    marker(state, tokens, "markupEmpty", "");
    advance(state);
    advance(state);
    pop(frames);
    return;
  }
  if (current(state) === ">") {
    marker(state, tokens, "markupChildren", "");
    advance(state);
    frame.mode = "children";
    return;
  }
  if (!separated) { lexError(state, "Expected whitespace before a markup attribute"); }
  marker(state, tokens, "markupAttribute", markupName(state));
  whiteSpace(state);
  if (current(state) !== "=") { lexError(state, "Expected '=' after markup attribute"); }
  advance(state);
  whiteSpace(state);
  const char = current(state);
  if (char === "{") { markupExpression(state, tokens, frames); }
  else if (char === "\"" || char === "'") { marker(state, tokens, "markupText", quotedMarkup(state, char)); }
  else { lexError(state, "Expected a quoted attribute or markup expression"); }
}
