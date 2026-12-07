import { requireType } from "./check-expression.js";
import { checkMember } from "./check-member.js";
import { isFunctionType } from "./value-types.js";
import { checkNativeArguments } from "./check-native-arguments.js";
import { canPassCallableArgument } from "./callable-argument.js";

export function callSymbol(symbols, callee) {
  const symbol = symbols.get(callee.name);
  return callee.member ? symbol?.namespace?.get(callee.member.name) : symbol;
}

export function resolveCall(expression, checkArgument, { symbols, findBinding, fail, calls, tailOwner, deferTail, accessModuleState, registerAsset }) {
  const { callee, args } = expression;
  const binding = findBinding(callee);
  const name = callee.member ? `${callee.name}.${callee.member.name}` : callee.name;
  if (binding) {
    const type = callee.member ? checkMember(binding.type, callee.member, fail) : binding.type;
    return checkCallable(type);
  }

  let target = callSymbol(symbols, callee);
  if (!target || target.namespace) fail(callee, `Unknown function '${name}'`);
  target = target.overloads?.get(args.length) ?? target;
  if (expression.spreadArguments && target.checkArguments) {
    fail(callee, `Function '${name}' requires explicit arguments`);
  }
  if (target.staticName) {
    accessModuleState();
    expression.staticCallee = target;
    return checkCallable(target.type);
  }
  if (target.checkArguments) checkArity(target.parameterTypes.length);
  const argumentTypes = target.checkArguments
    ? target.checkArguments(args, checkArgument, fail)
    : args.map((arg, index) => checkArgument(arg, target.parameterTypes?.[index]));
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
    : target.specialize ? target.specialize(argumentTypes) : target;
  expression.target = specialized;
  if (specialized.assetArgument !== undefined) {
    if (expression.spreadArguments) fail(callee, `Function '${name}' requires explicit arguments`);
    registerAsset(expression, specialized.assetArgument);
  }
  calls.add(specialized);
  if (specialized.returnType) return specialized.returnType;
  if (specialized === tailOwner) {
    deferTail(expression);
    return undefined;
  }
  specialized.recursiveReturn ??= specialized.inferRecursiveSeed?.() ?? specialized.returnEvidence?.type ?? "number";
  return specialized.recursiveReturn;

  function checkCallable(type) {
    if (!isFunctionType(type)) fail(callee, `Binding '${name}' is not callable`);
    checkArity(type.parameters.length);
    expression.callableParameters = type.parameters;
    for (const [index, arg] of args.entries()) {
      const expected = type.parameters[index];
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
