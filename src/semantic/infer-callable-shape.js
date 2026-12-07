import { callableParameterTypes } from "./callable-parameters.js";
import { checkMember } from "./check-member.js";
import { inferExpressionShape } from "./infer-expression-shape.js";
import { scalarReturnSummary } from "./infer-scalar-call.js";
import { probeProjection } from "./probe-projection.js";
import { functionType, isFunctionType } from "./value-types.js";
import { canPassCallableArgument, canSeedCallableResult } from "./callable-argument.js";

export function inferCallableResult(callee, args, context) {
  let type = context.lookup(callee.name);
  if (callee.member) {
    type = probeProjection((unknown) => checkMember(type, { ...callee.member }, unknown,
      (node) => inferExpressionShape(node, context)));
  }
  if (!isFunctionType(type) || type.parameters.length !== args.length) return undefined;
  const acceptsArgument = context.recursiveEvidence ? canSeedCallableResult : canPassCallableArgument;
  const matching = args.every((arg, index) => {
    const actual = inferExpressionShape(arg, context);
    const expected = type.parameters[index];
    return acceptsArgument(actual, expected);
  });
  return matching ? type.result : undefined;
}

export function inferCallableShape(node, context, symbols, active) {
  const closure = node.kind === "closure";
  const declaration = closure ? node : symbols.get(node.name);
  if (!declaration?.parameters || active.has(declaration)) return undefined;
  const summarize = closure ? scalarReturnSummary(node, symbols, undefined, context)
    : (context.recursiveEvidence && declaration.inferRecursiveReturn) || declaration.inferScalarReturn;
  if (!summarize) return undefined;
  active.add(declaration);
  try {
    const parameters = probeProjection((unknown) => closure
      ? callableParameterTypes(declaration.parameters, undefined, node, unknown, { outer: context, symbols, active, body: node.body })
      : declaration.callableParameterTypes(undefined, node, unknown, active));
    if (parameters === undefined) return undefined;
    const result = summarize(parameters, active, context.recursiveAssumption);
    return result === undefined ? undefined : functionType(parameters, result, !closure);
  } finally {
    active.delete(declaration);
  }
}
