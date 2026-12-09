import { parseExpression } from "./expressions.js";
import { generatorOperandPlan } from "./generator-operand-plan.js";
import { readYieldOperand } from "./yield-operand.js";

export function parseGeneratorValue(cursor, forwardReturn = false) {
  const plan = generatorOperandPlan(cursor, () => readYieldOperand(cursor, (input) => parseExpression(input, 1, plan)), forwardReturn);
  return plan.finish(parseExpression(cursor, 1, plan));
}
