import { callableParameterTypes } from "./callable-parameters.js";
import { checkMember } from "./check-member.js";
import { inferExpressionShape } from "./infer-expression-shape.js";
import { scalarReturnSummary } from "./infer-scalar-call.js";
import { probeProjection } from "./probe-projection.js";
import { functionType, isFunctionType, isNullableType, nullable } from "./value-types.js";
import { canPassCallableArgument, canSeedCallableResult } from "./callable-argument.js";
import { callableArgumentType, callableArityError, callableSignature } from "./variadic-signature.js";
import { declaredCallableSignature, declaredCallableType } from "./callable-value-signature.js";
import { instanceMethodValue, staticMethodValue } from "./method-values.js";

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
  const optional = node.kind === "optionalMember";
  const member = optional || node.kind === "member";
  const object = optional ? node.receiver : node.object;
  const local = member && (optional || context.shadows(object.name));
  const source = local ? inferExpressionShape(object, context) : undefined;
  const nullableReceiver = optional && isNullableType(source);
  const receiver = nullableReceiver ? source.inner : source;
  const declaration = member
    ? (local ? instanceMethodValue(symbols, receiver, node.member) : staticMethodValue(symbols, node))
    : closure ? node : symbols.get(node.name);
  if (!declaration?.parameters || declaration.classRole === "constructor" || active.has(declaration)) return undefined;
  const summarize = closure
    ? scalarReturnSummary(node, symbols, undefined, context, { recursiveEvidence: context.recursiveEvidence })
    : ((context.recursiveEvidence || member) && declaration.inferRecursiveReturn) || declaration.inferScalarReturn;
  if (!summarize) return undefined;
  active.add(declaration);
  try {
    const signature = probeProjection((unknown) => {
      if (!closure) return declaredCallableSignature(declaration, undefined, node, unknown, active, receiver);
      const types = callableParameterTypes(declaration.parameters, undefined, node, unknown, { outer: context, symbols, active, body: node.body });
      return callableSignature(declaration.parameters, types);
    });
    if (!signature) return undefined;
    const { types, variadic } = signature;
    const result = summarize(receiver ? [receiver, ...types] : types, active, context.recursiveAssumption, variadic);
    if (result === undefined) return undefined;
    if (closure) return functionType(types, result, false, undefined, variadic);
    const type = declaredCallableType(signature, result, undefined, receiver);
    return nullableReceiver || declaration.computedKey ? nullable(type) : type;
  } finally {
    active.delete(declaration);
  }
}
