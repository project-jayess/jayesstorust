import { ahead, at, fail, peek, take } from "./cursor.js";
import { startsArrow } from "./arrow-head.js";

function sameLine(syntax) {
  return peek(syntax).line === ahead(syntax, 1).line;
}

export function startsAsyncArrow(syntax) {
  return at(syntax, "async") && sameLine(syntax) && startsArrow(syntax, 1);
}

export function startsAsyncFunction(syntax) {
  const following = ahead(syntax, 1);
  return at(syntax, "async") && sameLine(syntax) && following.kind === "word" && following.text === "function";
}

export function readAsyncModifier(syntax) {
  if (!at(syntax, "async")) { return false; }
  if (!sameLine(syntax)) { fail(syntax, "Keep async and function on the same line"); }
  take(syntax);
  return true;
}
