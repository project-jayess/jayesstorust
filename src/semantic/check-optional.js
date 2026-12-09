import { checkMemberRead } from "./member-read-layout.js";
import { isFunctionType, isNullableType, nullable, typeName } from "./value-types.js";
import { canPassCallableArgument } from "./callable-argument.js";
import { prepareCallArguments } from "./call-argument-spread.js";
import { restoreGeneratorCallOperands } from "./generator-call-operands.js";
import { callableArgumentType, callableArityError } from "./variadic-signature.js";

export function checkOptional(expression, check, fail, { acceptsArgument = canPassCallableArgument, methodValue } = {}) {
  const receiver = check(expression.receiver);
  if (receiver === "null") return "null";
  const optional = isNullableType(receiver);
  const value = optional ? receiver.inner : receiver;
  let result;
  if (expression.kind === "optionalCall") {
    if (!isFunctionType(value)) fail(expression, "Optional calls require a function or null");
    restoreGeneratorCallOperands(expression);
    prepareCallArguments(expression, check, fail);
    const arity = callableArityError(value, expression.args);
    if (arity) fail(expression, `Optional call ${arity}`);
    for (const [index, arg] of expression.args.entries()) {
      const actual = check(arg);
      const expected = callableArgumentType(value, index);
      if (!acceptsArgument(actual, expected)) fail(arg, `Optional call arguments require ${typeName(expected)} values`);
    }
    result = value.result;
    expression.throws = value.throws;
  } else {
    result = methodValue?.(value) ?? checkMemberRead(expression, value, check, fail, true);
  }
  expression.presentType = result;
  return optional ? nullable(result) : result;
}
