import { parseBindingPattern } from "./binding-pattern.js";
import { parseExpression } from "./expressions.js";

export function parseParameters(cursor) {
  const parameters = [];
  while (!cursor.consume(")")) {
    const rest = cursor.consume("...");
    const pattern = rest ? cursor.identifier() : parseBindingPattern(cursor);
    const fallback = !rest && cursor.consume("=") ? parseExpression(cursor) : null;
    parameters.push({ pattern, fallback, rest });
    if (rest || !cursor.consume(",")) {
      cursor.expect(")", "Expected the end of the parameter list");
      break;
    }
  }
  return parameters;
}
