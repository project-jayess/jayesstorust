import { parseExpression } from "./expressions.js";
import { generatorOperandPlan } from "./generator-operand-plan.js";

const yieldDelimiters = new Set([";", ")", "]", "}", ",", ":"]);

export function parseGeneratorValue(cursor, allowDelegation = false) {
  const plan = generatorOperandPlan(cursor, () => readYield(cursor, allowDelegation, plan));
  return plan.finish(parseExpression(cursor, 1, plan));
}

function readYield(cursor, allowDelegation, plan) {
  const token = cursor.advance();
  const delegate = cursor.current.text === "*";
  if (delegate && !allowDelegation) cursor.fail("Use yield* as a generator statement or return value");
  if (delegate) cursor.advance();
  const bare = !delegate && (yieldDelimiters.has(cursor.current.text) ||
    cursor.current.kind === "templateMiddle" || cursor.current.kind === "templateTail");
  if (!bare && cursor.lineBreakBetween(token, cursor.current)) cursor.fail("Expected a value on the same line as 'yield'");
  const value = bare ? nullValue(token.offset) : parseExpression(cursor, 1, plan);
  return { value, offset: token.offset, delegate };
}

function nullValue(offset) {
  return { kind: "null", offset };
}
