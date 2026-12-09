import { functionType, typeName } from "./value-types.js";
import { canPassCallableArgument } from "./callable-argument.js";
import { callableArgumentType } from "./variadic-signature.js";

export function nativeCallbackContext(parameters, options = {}) {
  return { ...functionType(parameters, "null"), projectVariadic: true, ...options };
}

export function projectVariadicCallback(expression, expected, fail) {
  const source = expression.type;
  if (!expected.projectVariadic) fail(expression, "A fixed-arity callback requires a fixed callable signature");
  const { variadic, ...fixed } = source;
  const { parameters } = expected;
  if (parameters.length < variadic.minimum) {
    fail(expression, `Variadic callback requires at least ${variadic.minimum} arguments, but the API supplies ${parameters.length}`);
  }
  for (const [index, actual] of parameters.entries()) {
    const required = callableArgumentType(source, index);
    if (!canPassCallableArgument(actual, required)) {
      fail(expression, `Variadic callback argument ${index + 1} requires ${typeName(required)} values, got ${typeName(actual)}`);
    }
  }
  expression.variadicCallback = source;
  return { ...fixed, parameters };
}
