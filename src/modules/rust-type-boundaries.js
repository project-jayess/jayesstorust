import { rustSourceTokens } from "./rust-source-tokens.js";

const matching = new Map([["(", ")"], ["[", "]"], ["<", ">"], ["{", "}"]]);
const closing = new Set(matching.values());

export function* rustTypeBoundaries(source) {
  const tokens = rustSourceTokens();
  const stack = [];
  for (let match; (match = tokens.exec(source));) {
    const [token] = match;
    if (!stack.length) yield match;
    if (matching.has(token)) stack.push(matching.get(token));
    else if (closing.has(token) && stack.pop() !== token) return;
  }
}
