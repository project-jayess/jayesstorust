import { parseParameters } from "./parameters.js";
import { startsAsyncPrefix, withAsyncGenerator, wrapAsyncBody } from "./async-body.js";

export function parseArrowFunction(cursor, parseExpression) {
  if (cursor.asyncGenerator) {
    return withAsyncGenerator(cursor, false, () => parseArrowFunction(cursor, parseExpression));
  }
  const { offset } = cursor.current;
  const asyncParameters = startsAsyncPrefix(cursor) ? readArrowParameters(cursor, 1) : null;
  const parameters = asyncParameters ?? readArrowParameters(cursor);
  if (!parameters) return undefined;
  const body = cursor.current.text === "{"
    ? cursor.functionBody()
    : [{ kind: "return", value: parseExpression(cursor), offset }];
  return { kind: "closure", parameters, offset,
    body: asyncParameters ? wrapAsyncBody(cursor, body, parameters, offset) : body };
}

function readArrowParameters(cursor, prefix = 0) {
  const first = cursor.peek(prefix);
  if (first.kind === "identifier") {
    const arrow = cursor.peek(prefix + 1);
    if (arrow.text !== "=>" || cursor.lineBreakBetween(first, arrow)) return null;
    if (prefix) cursor.advance();
    const param = cursor.identifier();
    cursor.expect("=>");
    return [{ pattern: param, fallback: null, rest: false }];
  }
  if (first.text !== "(") return null;

  let depth = 1;
  let index = prefix;
  let end;
  let previous = first;
  do {
    end = cursor.peek(++index);
    if (end.kind === "end") return null;
    if (end.text === "<" && (["(", "[", "{", "=", ",", ":", "?", "=>"].includes(previous.text) ||
      previous.kind === "templateHead" || previous.kind === "templateMiddle")) return null;
    if (end.text === "(") depth++;
    if (end.text === ")") depth--;
    previous = end;
  } while (depth);
  const arrow = cursor.peek(index + 1);
  if (arrow.text !== "=>" || cursor.lineBreakBetween(end, arrow)) return null;
  if (prefix) cursor.advance();
  cursor.expect("(");
  const params = parseParameters(cursor);
  cursor.expect("=>");
  return params;
}

