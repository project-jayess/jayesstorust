import { requireType } from "./check-expression.js";
import { checkMember } from "./check-member.js";
import { isFunctionType } from "./value-types.js";
import { checkNativeArguments } from "./check-native-arguments.js";
import { canPassCallableArgument } from "./callable-argument.js";
import { checkNativeCallbackEffects } from "./native-callback-effects.js";
import { typePredicate } from "./type-predicate.js";
import { callableArgumentType, callableArityError } from "./variadic-signature.js";
import { hasRuntimeSpread } from "./call-argument-spread.js";
import { classMethod } from "./class-declarations.js";
import { callSymbol } from "./namespace-bindings.js";
import { knownMemberName } from "../ast/class-member-name.js";
import { cursorArgumentShapes } from "./generator-completion-analysis.js";
import { resolveSuperDispatch } from "./class-super-dispatch.js";
import { classKeySelection } from "./class-computed-names.js";
import { runtimeClassLookup } from "./runtime-class-lookup.js";
import { resolveRuntimeClassCall } from "./runtime-class-calls.js";
import { expressMethod } from "../stdlib/express.js";

export function resolveCall(expression, checkArgument, {
  symbols, findBinding, fail, calls, tailOwner, deferTail, accessModuleState, registerAsset, inference, throwEffect, awaited,
}) {
  const { callee, args } = expression;
  const evaluatedReceiver = expression.receiver;
  const binding = evaluatedReceiver ? { type: checkArgument(evaluatedReceiver) } : findBinding(callee);
  if (!expression.construct && !evaluatedReceiver) {
    const plan = runtimeClassLookup(symbols, callee, binding?.type, callee.member, "call");
    if (plan) return resolveRuntimeClassCall(expression, plan, checkArgument, binding?.type, { symbols, calls, inference, fail, accessModuleState });
  }
  if (callee.runtimeSuper) {
    return resolveSuperDispatch(expression, checkArgument, binding?.type, { symbols, calls, inference, fail, accessModuleState });
  }
  if (callee.member?.subscript && knownMemberName(callee.member) === undefined) {
    fail(callee.member, "Indexed calls require a string literal key or a class receiver");
  }
  const receiver = callee.sourceName ?? callee.name;
  const member = evaluatedReceiver ? callee : callee.member;
  const memberName = member && knownMemberName(member);
  const name = evaluatedReceiver ? memberName : member ? `${receiver}.${memberName}` : receiver;
  if (binding && expression.construct) fail(callee, `'${name}' must name a class declaration`);
  const method = binding && !evaluatedReceiver && classMethod(symbols, binding.type, member, fail);
  const nativeMethod = binding && memberName !== undefined && expressMethod(binding.type, memberName);
  if (binding && !method && !nativeMethod) {
    const type = member ? checkMember(binding.type, member, fail, checkArgument) : binding.type;
    return checkCallable(type);
  }

  let target = method || nativeMethod || callSymbol(symbols, callee, fail);
  const constructor = target?.classRole === "constructor";
  if (expression.construct && !constructor) fail(callee, `'${name}' must name a class declaration`);
  if (constructor && !expression.construct) fail(callee, `Use 'new' to construct class '${name}'`);
  if (!target || target.namespace) fail(callee, `Unknown function '${name}'`);
  expression.classKey = classKeySelection(target, memberName, callee, { fail, accessModuleState });
  target = target.overloads?.get(args.length) ?? target;
  if (expression.spreadArguments && target.checkArguments) {
    fail(callee, `Function '${name}' requires explicit arguments`);
  }
  if (target.staticName) {
    if (target.classStaticField && target.type === undefined) {
      fail(callee, `Cannot use static field '${memberName}' before its initializer`);
    }
    accessModuleState();
    expression.staticCallee = target;
    return checkCallable(target.type);
  }
  if (hasRuntimeSpread(args)) fail(callee, "Call spread requires a fixed array or a variadic target");
  if (expression.baseInitialization && target.parameters.slice(args.length).some(({ fallback, rest }) => !fallback && !rest)) {
    fail(expression, "The base constructor requires additional arguments");
  }
  if ((target.checkArguments || target.specializeNative) && !target.restType) checkArity(target.parameterTypes.length);
  if (target.restType && args.length < target.parameterTypes.length) {
    fail(callee, `Function '${name}' expects at least ${target.parameterTypes.length} arguments, got ${args.length}`);
  }
  const argumentTypes = target.checkArguments
    ? target.checkArguments(args, checkArgument, fail)
    : args.map((arg, index) => checkArgument(arg, target.parameterTypes?.[index]));
  if (method) {
    expression.methodReceiver = true;
    argumentTypes.unshift(binding.type);
  }
  if (target.specializeNative) target = target.specializeNative(argumentTypes, args, fail, callee);
  if (target.parameterTypes) {
    const { parameterTypes, restType } = target;
    if (!restType) checkArity(parameterTypes.length);
    const parameters = args.map((_, index) => parameterTypes[index] ?? restType);
    checkNativeArguments(expression, name, argumentTypes, parameters, fail, Boolean(target.rustSignature));
  } else if (target.dependency) checkNumericSignature(target.arity);
  const specialized = target.resolveIntrinsic
    ? target.resolveIntrinsic(argumentTypes, args, fail)
    : target.specialize ? target.specialize(argumentTypes, inference, undefined, cursorArgumentShapes(args, method)) : target;
  expression.target = specialized;
  if (nativeMethod) expression.nativeMethod = binding.type;
  expression.throws = specialized.throws;
  if (!target.acceptsThrowingCallbacks && !specialized.worker && !specialized.workerBatch &&
      (specialized.intrinsic || specialized.dependency || specialized.rustSignature) &&
      !typePredicate(specialized.intrinsic, argumentTypes)) {
    checkNativeCallbackEffects(argumentTypes, args, name, fail, target.synchronousCallback);
  }
  if (specialized.assetArgument !== undefined) {
    if (expression.spreadArguments) fail(callee, `Function '${name}' requires explicit arguments`);
    registerAsset(expression, specialized.assetArgument);
  }
  calls.add(specialized);
  if (specialized.returnType) return specialized.returnType;
  const assumption = inference.backEdge(specialized);
  throwEffect(assumption?.throws, expression);
  if (awaited && assumption?.returnType === undefined) throwEffect(assumption?.rejection, expression);
  if (specialized === tailOwner) {
    deferTail(expression);
    return undefined;
  }
  return inference.requireResult(specialized, expression, fail);

  function checkCallable(type) {
    if (!isFunctionType(type)) fail(callee, `Binding '${name}' is not callable`);
    const arity = callableArityError(type, args);
    if (arity) fail(callee, `Function '${name}' ${arity}`);
    expression.callableType = type;
    expression.calledCursorShapes = member ? undefined : binding?.callCursorShapes;
    expression.throws = type.throws;
    for (const [index, arg] of args.entries()) {
      const expected = callableArgumentType(type, index);
      const actual = checkArgument(arg, expected);
      if (!canPassCallableArgument(actual, expected)) requireType(actual, expected, arg, "Function arguments", fail);
    }
    return type.result;
  }

  function checkNumericSignature(arity) {
    checkArity(arity);
    for (const [index, arg] of args.entries()) {
      requireType(argumentTypes[index], "number", arg, "Function arguments", fail);
    }
  }

  function checkArity(arity) {
    if (args.length !== arity) fail(callee, `Function '${name}' expects ${arity} arguments, got ${args.length}`);
  }
}
