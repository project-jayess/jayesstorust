import { rustSourceTokens } from "./rust-source-tokens.js";

export function rustBorrowedTuple(type) {
  const tuple = /^&(?:'static )?(\(.*\))$/u.exec(type)?.[1];
  return tuple && rustTupleFields(tuple) ? tuple : undefined;
}

export function rustTupleFields(type) {
  if (!type.startsWith("(") || !type.endsWith(")")) return undefined;
  const text = type.slice(1, -1);
  const fields = splitRustTypeList(text);
  return fields && (fields.length > 1 || text.endsWith(",")) ? fields : undefined;
}

const closing = new Map([["(", ")"], ["[", "]"], ["<", ">"], ["{", "}"]]);
const closeTokens = new Set(closing.values());

export function splitRustTypeList(text) {
  const fields = [];
  const stack = [];
  let start = 0;
  for (const { 0: token, index } of text.matchAll(rustSourceTokens())) {
    if (closing.has(token)) stack.push(closing.get(token));
    else if (closeTokens.has(token)) {
      if (stack.pop() !== token) return undefined;
    } else if (token === "," && !stack.length) {
      const field = text.slice(start, index).trim();
      if (!field) return undefined;
      fields.push(field);
      start = index + 1;
    }
  }
  if (stack.length) return undefined;
  const tail = text.slice(start).trim();
  if (tail) fields.push(tail);
  return fields;
}
