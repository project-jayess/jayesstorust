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

export function resolveCall(expression, checkArgument, {
  symbols, findBinding, fail, calls, tailOwner, deferTail, accessModuleState, registerAsset, inference, throwEffect, awaited,
}) {
  const { callee, args } = expression;
  const binding = findBinding(callee);
  const receiver = callee.sourceName ?? callee.name;
  const name = callee.member ? `${receiver}.${callee.member.name}` : receiver;
  if (binding && expression.construct) fail(callee, `'${name}' must name a class declaration`);
  const method = classMethod(symbols, binding?.type, callee.member, fail);
  if (binding && !method) {
    const type = callee.member ? checkMember(binding.type, callee.member, fail) : binding.type;
    return checkCallable(type);
  }

  let target = method ?? callSymbol(symbols, callee);
  const constructor = target?.classRole === "constructor";
  if (expression.construct && !constructor) fail(callee, `'${name}' must name a class declaration`);
  if (constructor && !expression.construct) fail(callee, `Use 'new' to construct class '${name}'`);
  if (!target || target.namespace) fail(callee, `Unknown function '${name}'`);
  target = target.overloads?.get(args.length) ?? target;
  if (expression.spreadArguments && target.checkArguments) {
    fail(callee, `Function '${name}' requires explicit arguments`);
  }
  if (target.staticName) {
    if (target.classStaticField && target.type === undefined) {
      fail(callee, `Cannot use static field '${callee.member.name}' before its initializer`);
    }
    accessModuleState();
    expression.staticCallee = target;
    return checkCallable(target.type);
  }
  if (hasRuntimeSpread(args)) fail(callee, "Call spread requires a fixed array or a variadic target");
  if (target.checkArguments || target.specializeNative) checkArity(target.parameterTypes.length);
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
    if (restType && args.length < parameterTypes.length) {
      fail(callee, `Function '${name}' expects at least ${parameterTypes.length} arguments, got ${args.length}`);
    }
    if (!restType) checkArity(parameterTypes.length);
    const parameters = args.map((_, index) => parameterTypes[index] ?? restType);
    checkNativeArguments(expression, name, argumentTypes, parameters, fail, Boolean(target.rustSignature));
  } else if (target.dependency) checkNumericSignature(target.arity);
  const specialized = target.resolveIntrinsic
    ? target.resolveIntrinsic(argumentTypes, args, fail)
    : target.specialize ? target.specialize(argumentTypes, inference) : target;
  expression.target = specialized;
  expression.throws = specialized.throws;
  if (!target.acceptsThrowingCallbacks && !specialized.worker && !specialized.workerBatch &&
      (specialized.intrinsic || specialized.dependency || specialized.rustSignature) &&
      !typePredicate(specialized.intrinsic, argumentTypes)) {
    checkNativeCallbackEffects(argumentTypes, args, name, fail);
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
