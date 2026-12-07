import { parseExpression } from "./expressions.js";

export function parseThrowStatement(cursor, token, readValue = parseExpression) {
  if (cursor.lineBreakBetween(token, cursor.current)) cursor.fail("Expected a value on the same line as 'throw'");
  const value = readValue(cursor);
  cursor.expect(";");
  return { kind: "throw", value, offset: token.offset };
}
