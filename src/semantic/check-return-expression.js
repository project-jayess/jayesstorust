import { checkExpression } from "./check-expression.js";
import { joinTypes } from "./value-types.js";

export function checkReturnExpression(expression, context, deferred, inference) {
  if (expression.kind !== "conditional") {
    return checkExpression(expression, { ...context, tailReturn: expression });
  }
  checkExpression(expression.condition, context);
  const before = deferred.length;
  const checkArm = (child, truth) => {
    const check = () => context.withGuard(expression.condition, truth, () =>
      checkReturnExpression(child, context, deferred, inference));
    return inference ? inference.check(check) : check();
  };
  const yes = checkArm(expression.consequent, true);
  const no = checkArm(expression.alternate, false);
  if (deferred.length > before) deferred.push(expression);
  const evidence = [yes, no].filter((type) => type !== undefined);
  expression.type = evidence.length ? joinTypes(evidence) : undefined;
  return expression.type;
}

export function finalizeReturnExpressions(deferred, resultType) {
  for (const expression of deferred) {
    expression.type = expression.kind === "conditional"
      ? joinTypes([expression.consequent.type, expression.alternate.type].filter((type) => type !== undefined))
      : resultType;
  }
}
