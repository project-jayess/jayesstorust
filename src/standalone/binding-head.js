import { at, expect, take } from "./cursor.js";
import { skipExpression } from "./token-span.js";

export function emptyBindingHead() { return { start: -1, kind: "" }; }

export function isBindingPattern(syntax) {
  return at(syntax, "[") || at(syntax, "{");
}

export function bindingHead(syntax) {
  const start = syntax.index;
  const array = take(syntax).text === "[";
  const end = array ? "]" : "}";
  skipExpression(syntax, end, end);
  expect(syntax, end);
  return { start, kind: array ? "array" : "record" };
}
