import { parseGeneratorValue } from "./generator-value.js";
import { splitGeneratorSuspensions, suspendedGeneratorSteps } from "./generator-value-steps.js";
import { parseThrowStatement } from "./throw-statement.js";

export function parseGeneratorSuspension(cursor, token, prefix) {
  if (cursor.consume("throw")) {
    const statement = parseThrowStatement(cursor, token, parseGeneratorValue);
    return suspensionSteps(statement, prefix, { completion: true });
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
  if (completion && value.kind === "directYield" && value.delegate) {
    return [{
      kind: "closure", parameters: [], offset: token.offset, delegate: true, delegateReturn: true,
      body: [...prefix, { kind: "return", value: value.value, offset: value.offset }],
    }];
  }
  const statement = { kind: completion ? "generatorReturn" : "return", value, offset: token.offset };
  return suspensionSteps(statement, prefix, { delegate, completion });
}

function suspensionSteps(statement, prefix, flags) {
  const suspensions = splitGeneratorSuspensions(statement);
  const step = {
    kind: "closure", parameters: [], offset: statement.offset, ...flags,
    body: suspensions.length ? [statement] : [...prefix, statement],
  };
  return suspensions.length ? suspendedGeneratorSteps(suspensions, prefix, step) : [step];
}
