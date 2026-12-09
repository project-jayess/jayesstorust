export function typedIntrinsic(name, arity, result, throwEffect) {
  return {
    parameterTypes: Array(arity).fill("any"),
    inferReturnType: result,
    resolveIntrinsic(types, args, fail) {
      return { intrinsic: name, returnType: result(types, args, fail), throws: throwEffect?.(types) };
    },
  };
}

export function synchronousCallbackIntrinsic(name, arity, callbackIndex, result) {
  return {
    ...typedIntrinsic(name, arity, result, (types) => types[callbackIndex].throws),
    synchronousCallback: callbackIndex,
  };
}
