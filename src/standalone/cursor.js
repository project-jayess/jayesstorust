import { get, join } from "jayess:array";
import { includes } from "jayess:string";
import { failAt } from "./diagnostic.js";

export function cursor(tokens, filename, index, path = filename) {
  return { tokens, filename, index, path };
}

export function peek(state) {
  return ahead(state, 0);
}

export function ahead(state, distance) {
  return get(state.tokens, state.index + distance) ?? { kind: "end", text: "", line: 1, column: 1, filename: state.filename };
}

export function take(state) {
  const item = peek(state);
  if (item.kind !== "end") { state.index = state.index + 1; }
  return item;
}

export function at(state, text) {
  const item = peek(state);
  return (item.kind === "symbol" || item.kind === "word") && item.text === text;
}

export function accept(state, text) {
  if (!at(state, text)) { return false; }
  take(state);
  return true;
}

export function fail(state, message) {
  const item = peek(state);
  failAt(item.filename, item.line, item.column, message);
}

export function expect(state, text) {
  if (!accept(state, text)) { fail(state, join(["Expected '", text, "'"], "")); }
}

export function name(state) {
  const item = peek(state);
  const reserved = " await break case catch class const continue debugger default delete do else export extends false finally for function if import in instanceof let new null return super switch this throw true try typeof var void while with yield ";
  if (item.kind !== "word" || includes(reserved, join([" ", item.text, " "], ""))) {
    fail(state, "Expected an identifier");
  }
  take(state);
  return item.text;
}

export function string(state) {
  const item = peek(state);
  if (item.kind !== "string") { fail(state, "Expected a quoted string"); }
  take(state);
  return item.text;
}
