import { captureStorageDepth } from "./container-value-types.js";
import { callableSignature } from "./variadic-signature.js";
import { functionType } from "./value-types.js";

export function declaredCallableSignature(declaration, expected, node, fail, active, receiver) {
  const inferred = declaration.callableParameterTypes(expected, node, fail, active, receiver);
  const parameters = receiver ? declaration.parameters.slice(1) : declaration.parameters;
  return callableSignature(parameters, inferred, expected);
}

export function declaredCallableType({ types, variadic }, result, throws, receiver) {
  const depth = receiver ? captureStorageDepth([receiver]) : 0;
  const type = functionType(types, result, depth === 0, throws, variadic);
  if (depth > 0) type.storageDepth = depth;
  return type;
}
