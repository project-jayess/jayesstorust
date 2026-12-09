import { declaredCallableSignature, declaredCallableType } from "./callable-value-signature.js";

export function resolveFunctionValue(identifier, symbols, context, expected) {
  const declaration = symbols.get(identifier.name);
  if (!declaration?.specialize) return undefined;
  if (declaration.classRole === "constructor") {
    context.fail(identifier, `Use 'new' to construct class '${declaration.name.name}'`);
  }
  return resolveDeclaredFunctionValue(identifier, declaration, context, expected);
}

export function resolveDeclaredFunctionValue(node, declaration, { calls, fail, inference }, expected, receiver) {
  const signature = declaredCallableSignature(declaration, expected, node, fail, new Set([declaration]), receiver);
  const argumentsWithReceiver = receiver ? [receiver, ...signature.types] : signature.types;
  const variant = declaration.specialize(argumentsWithReceiver, inference, signature.variadic);
  if (!variant.returnType) fail(node, "Cannot infer a recursive function value");
  if (receiver) node.boundMethod = variant;
  else {
    if (inference) inference.callables.add(variant);
    else variant.asCallable = true;
    node.functionValue = variant;
  }
  calls.add(variant);
  return declaredCallableType(signature, variant.returnType, variant.throws, receiver);
}
