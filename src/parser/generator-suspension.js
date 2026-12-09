import { parseGeneratorValue } from "./generator-value.js";
import { suspendGeneratorStatement } from "./generator-value-steps.js";
import { generatorReturnSteps } from "./generator-return.js";
import { parseThrowStatement } from "./throw-statement.js";

export function parseGeneratorSuspension(cursor, token, prefix) {
  if (cursor.consume("throw")) {
    const statement = parseThrowStatement(cursor, token, parseGeneratorValue);
    return suspendGeneratorStatement(statement, prefix, { completion: true });
  }
  const completion = cursor.consume("return");
  if (!completion) cursor.expect("yield", "Expected a generator yield or statement");
  let delegate = false;
  let value;
  if (cursor.consume(";")) {
    value = { kind: "null", offset: token.offset };
  } else {
    delegate = !completion && !cursor.lineBreakBetween(token, cursor.current) && cursor.consume("*");
    if (cursor.lineBreakBetween(token, cursor.current)) {
      cursor.fail(`Expected an expression on the same line as '${token.text}'`);
    }
    value = parseGeneratorValue(cursor, completion);
    cursor.expect(";");
  }
  if (completion) return generatorReturnSteps(value, prefix, token.offset);
  return suspendGeneratorStatement({ kind: "return", value, offset: token.offset }, prefix, { delegate, forwardsInput: delegate });
}
