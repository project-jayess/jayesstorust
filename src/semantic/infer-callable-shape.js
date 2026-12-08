import { callableParameterTypes } from "./callable-parameters.js";
import { checkMember } from "./check-member.js";
import { inferExpressionShape } from "./infer-expression-shape.js";
import { scalarReturnSummary } from "./infer-scalar-call.js";
import { probeProjection } from "./probe-projection.js";
import { functionType, isFunctionType } from "./value-types.js";
import { canPassCallableArgument, canSeedCallableResult } from "./callable-argument.js";
import { callableArgumentType, callableArityError, callableSignature } from "./variadic-signature.js";

export function inferCallableResult(callee, args, context) {
  let type = context.lookup(callee.name);
  if (callee.member) {
    type = probeProjection((unknown) => checkMember(type, { ...callee.member }, unknown,
      (node) => inferExpressionShape(node, context)));
  }
  return inferTypedCallableResult(type, args, context);
}

export function inferTypedCallableResult(type, args, context) {
  if (!isFunctionType(type) || callableArityError(type, args)) return undefined;
  const acceptsArgument = context.recursiveEvidence ? canSeedCallableResult : canPassCallableArgument;
  const matching = args.every((arg, index) => {
    const actual = arg.minimumCount === undefined ? inferExpressionShape(arg, context) : arg.type;
    const expected = callableArgumentType(type, index);
    return acceptsArgument(actual, expected);
  });
  return matching ? type.result : undefined;
}

export function inferCallableShape(node, context, symbols, active) {
  const closure = node.kind === "closure";
  const declaration = closure ? node : symbols.get(node.name);
  if (!declaration?.parameters || declaration.classRole === "constructor" || active.has(declaration)) return undefined;
  const summarize = closure
    ? scalarReturnSummary(node, symbols, undefined, context, { recursiveEvidence: context.recursiveEvidence })
    : (context.recursiveEvidence && declaration.inferRecursiveReturn) || declaration.inferScalarReturn;
  if (!summarize) return undefined;
  active.add(declaration);
  try {
    const inferred = probeProjection((unknown) => closure
      ? callableParameterTypes(declaration.parameters, undefined, node, unknown, { outer: context, symbols, active, body: node.body })
      : declaration.callableParameterTypes(undefined, node, unknown, active));
    if (inferred === undefined) return undefined;
    const { types, variadic } = callableSignature(declaration.parameters, inferred);
    const result = summarize(types, active, context.recursiveAssumption, variadic);
    return result === undefined ? undefined : functionType(types, result, !closure, undefined, variadic);
  } finally {
    active.delete(declaration);
  }
}
