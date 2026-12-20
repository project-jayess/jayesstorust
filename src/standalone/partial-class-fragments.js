import { mutable, pop, push } from "jayess:array";
import { tokenList } from "./lexer.js";
import { accept, ahead, at, cursor, expect, peek, take } from "./cursor.js";
import { readClassHead } from "./class-declaration.js";
import { readBlockStart } from "./token-span.js";

export function partialFragments() {
  const parts = mutable([{ tokens: tokenList(), path: "", start: 0, end: 0, name: "", exported: "",
    classStart: 0, header: 0, base: "", open: 0, close: 0 }]);
  pop(parts);
  return parts;
}

function isToken(state, distance, kind, text) {
  const token = ahead(state, distance);
  return token.kind === kind && token.text === text;
}

function wrapper(state) {
  var prefix = 0;
  if (at(state, "export")) { prefix = isToken(state, 1, "word", "default") ? 2 : 1; }
  if (isToken(state, prefix, "word", "partial") && isToken(state, prefix + 1, "symbol", "(") &&
      isToken(state, prefix + 2, "word", "class")) { return prefix; }
  return -1;
}

function readFragment(state, prefix) {
  const start = state.index;
  state.index = start + prefix;
  expect(state, "partial");
  expect(state, "(");
  const classStart = state.index;
  expect(state, "class");
  const head = readClassHead(state);
  const open = readBlockStart(state);
  const close = state.index - 1;
  expect(state, ")");
  expect(state, ";");
  return { tokens: state.tokens, path: state.path, start, end: state.index, name: head.identifier,
    exported: prefix === 2 ? "default" : (prefix === 1 ? head.identifier : ""),
    classStart, header: head.offset + 1, base: head.base, open, close };
}

export function scanPartialFragments(tokens, filename, path) {
  const parts = partialFragments();
  const state = cursor(tokens, filename, 0, path);
  var depth = 0;
  var boundary = true;
  while (peek(state).kind !== "end") {
    const prefix = depth === 0 && boundary ? wrapper(state) : -1;
    if (prefix >= 0) { push(parts, readFragment(state, prefix)); continue; }
    const token = take(state);
    boundary = token.kind === "symbol" && (token.text === ";" || token.text === "}");
    if (token.kind === "symbol") {
      if (token.text === "(" || token.text === "[" || token.text === "{") { depth = depth + 1; }
      if (token.text === ")" || token.text === "]" || token.text === "}") { depth = depth - 1; }
    }
  }
  return parts;
}
