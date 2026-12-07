import { rustConstLength } from "./rust-const-length.js";
import { rustItemPathPattern } from "./rust-scoped-path.js";

const precedence = new Map([["+", 1], ["-", 1], ["*", 2], ["/", 2], ["%", 2]]);
const calculate = new Map([
  ["+", (left, right) => left + right], ["-", (left, right) => left - right],
  ["*", (left, right) => left * right], ["/", (left, right) => left / right],
  ["%", (left, right) => left % right],
]);
const maxPortableLength = 0xffff_ffffn;
const lengthTokens = new RegExp(String.raw`${rustItemPathPattern}|\w+|[^\s]`, "gu");

export function normalizeRustArrayLengths(type, resolveConstant) {
  return type.replace(/;\s*([^;\[\]]+)\]/gu, (length, expression) => {
    const resolved = rustConstLength(expression) ?? rustBracedLength(expression, resolveConstant)
      ?? rustLengthExpression(expression, resolveConstant);
    return resolved === undefined ? length : `; ${resolved}]`;
  });
}

export function rustBracedLength(text, resolveConstant) {
  const expression = /^\{([\s\S]*)\}$/u.exec(text.trim())?.[1];
  return expression === undefined ? undefined : rustLengthExpression(expression, resolveConstant);
}

export function rustLengthExpression(text, resolveConstant = () => undefined) {
  const tokens = text.match(lengthTokens);
  if (!tokens || tokens.length > 128) return undefined;
  let index = 0;

  const operand = () => {
    const token = tokens[index++];
    if (token === "(") {
      const value = expression();
      return tokens[index++] === ")" ? value : undefined;
    }
    const literal = token && (rustConstLength(token) ?? resolveConstant(token.replace(/\s/gu, "")));
    return literal === undefined ? undefined : BigInt(literal);
  };

  function expression(minimum = 1) {
    let left = operand();
    if (!portable(left)) return undefined;
    while ((precedence.get(tokens[index]) ?? 0) >= minimum) {
      const operator = tokens[index++];
      const right = expression(precedence.get(operator) + 1);
      if (right === undefined || (right === 0n && (operator === "/" || operator === "%"))) return undefined;
      left = calculate.get(operator)(left, right);
      if (!portable(left)) return undefined;
    }
    return left;
  }

  const value = expression();
  return index === tokens.length ? value?.toString() : undefined;
}

function portable(value) {
  return value !== undefined && value >= 0n && value <= maxPortableLength;
}
