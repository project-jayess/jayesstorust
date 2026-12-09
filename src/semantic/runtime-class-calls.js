import { checkRuntimeMemberKey, resolveRuntimeKey } from "./runtime-class-lookup.js";
import { hasRuntimeSpread } from "./call-argument-spread.js";
import { callableArgumentType, callableArityError } from "./variadic-signature.js";
import { canPassCallableArgument } from "./callable-argument.js";
import { cursorArgumentShapes, distinctCompletionShapes } from "./generator-completion-analysis.js";
import { isFunctionType, joinTypes, typeName } from "./value-types.js";
import { joinThrows } from "./local-exceptions.js";
import { selectedClassCandidates } from "../ast/runtime-class-key-source.js";

export function resolveRuntimeClassCall(call, plan, check, receiver, context) {
  const { callee, args } = call;
  const { calls, inference, fail, accessModuleState } = context;
  checkRuntimeMemberKey(callee.member, check, fail);
  if (hasRuntimeSpread(args)) fail(callee, "Class member calls require a fixed argument spread");
  const inputs = args.map((arg) => check(arg));
  const cursorShapes = cursorArgumentShapes(args, receiver);
  const matches = [];
  for (const candidate of selectedClassCandidates(plan.candidates, callee.member)) {
    const { target, slot } = candidate;
    if (target?.classRole) {
      const key = resolveRuntimeKey(candidate, callee, context);
      const variant = target.specialize(receiver ? [receiver, ...inputs] : inputs, inference, undefined, cursorShapes);
      calls.add(variant);
      const assumption = variant.returnType === undefined ? inference.backEdge(variant) : undefined;
      const result = variant.returnType ?? inference.requireResult(variant, call, fail);
      matches.push({ key, variant, result, throws: variant.throws ?? assumption?.throws });
      continue;
    }
    const callable = slot?.type ?? target.type;
    if (!isFunctionType(callable)) continue;
    const key = resolveRuntimeKey(candidate, callee, context);
    if (!slot) accessModuleState();
    const arity = callableArityError(callable, args);
    if (arity) fail(callee, `Class member call ${arity}`);
    for (const [index, actual] of inputs.entries()) {
      const expected = callableArgumentType(callable, index);
      if (!canPassCallableArgument(actual, expected)) {
        fail(args[index], `Class member call arguments require ${typeName(expected)} values, got ${typeName(actual)}`);
      }
    }
    matches.push({ key, slot, ...(!slot && { staticBinding: target }), callable, result: callable.result, throws: callable.throws });
  }
  if (!matches.length) fail(callee, "Class member call has no callable targets");
  call.runtimeClassCall = { receiver: plan.receiver, matches };
  call.methodReceiver = plan.receiver;
  call.throws = joinThrows(...matches.map(({ throws }) => throws));
  const shapes = matches.map(({ variant }) => variant?.returnCursorShapes);
  if (shapes.every(Boolean)) call.calledCursorShapes = distinctCompletionShapes(shapes.flat());
  return joinTypes(matches.map(({ result }) => result));
}
