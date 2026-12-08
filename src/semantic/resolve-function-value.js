import { functionType } from "./value-types.js";
import { callableSignature } from "./variadic-signature.js";

export function resolveFunctionValue(identifier, symbols, calls, fail, expected, inference) {
  const declaration = symbols.get(identifier.name);
  if (!declaration?.specialize) return undefined;
  if (declaration.classRole === "constructor") {
    fail(identifier, `Use 'new' to construct class '${declaration.name.name}'`);
  }
  const inferred = declaration.callableParameterTypes(expected, identifier, fail, new Set([declaration]));
  const { types, variadic } = callableSignature(declaration.parameters, inferred, expected);
  const variant = declaration.specialize(types, inference, variadic);
  if (!variant.returnType) fail(identifier, "Cannot infer a recursive function value");
  if (inference) inference.callables.add(variant);
  else variant.asCallable = true;
  identifier.functionValue = variant;
  calls.add(variant);
  return functionType(variant.argumentTypes, variant.returnType, true, variant.throws, variadic);
}
