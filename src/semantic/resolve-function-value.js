import { functionType } from "./value-types.js";

export function resolveFunctionValue(identifier, symbols, calls, fail, expected) {
  const declaration = symbols.get(identifier.name);
  if (!declaration?.specialize) return undefined;
  const types = declaration.callableParameterTypes(expected, identifier, fail, new Set([declaration]));
  const variant = declaration.specialize(types);
  if (!variant.returnType) fail(identifier, "Cannot infer a recursive function value");
  variant.asCallable = true;
  identifier.functionValue = variant;
  calls.add(variant);
  return functionType(variant.argumentTypes, variant.returnType, true);
}
