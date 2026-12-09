import { hasRuntimeSpread } from "./call-argument-spread.js";
import { cursorArgumentShapes, distinctCompletionShapes } from "./generator-completion-analysis.js";
import { joinTypes, typeName } from "./value-types.js";
import { joinThrows } from "./local-exceptions.js";
import { superMembers } from "./super-members.js";
import { classKeySelection } from "./class-computed-names.js";

function superMethods(symbols, callee) {
  return [...superMembers(symbols, callee.name, callee.member)].filter(([, candidate]) => candidate.classRole);
}

export function inferSuperDispatch(node, symbols, infer) {
  const { callee } = node;
  const results = superMethods(symbols, callee).map(([name]) => {
    const member = { name, superOwnerId: callee.member.superOwnerId, offset: callee.member.offset };
    return infer({ ...node, callee: { ...callee, member, runtimeSuper: false } });
  });
  return results.length && results.every((type) => type !== undefined) ? joinTypes(results) : undefined;
}

export function resolveSuperDispatch(expression, check, receiver, context) {
  const { symbols, calls, inference, fail } = context;
  const { callee, args } = expression;
  const key = callee.member.subscript;
  const keyType = check(key);
  if (keyType !== "string") fail(key, `Super method keys require string values, got ${typeName(keyType)}`);
  if (hasRuntimeSpread(args)) fail(callee, "Call spread requires a fixed array or a variadic target");
  const methods = superMethods(symbols, callee);
  if (!methods.length) fail(callee, "Base class has no public methods for a computed super call");
  const types = args.map((arg) => check(arg));
  if (receiver) types.unshift(receiver);
  const cursorShapes = cursorArgumentShapes(args, receiver);
  const results = [];
  const effects = [];
  expression.methodReceiver = Boolean(receiver);
  expression.superTargets = methods.map(([name, method]) => {
    const selection = classKeySelection(method, name, key, context);
    const target = method.specialize(types, inference, undefined, cursorShapes);
    calls.add(target);
    const assumed = target.returnType === undefined ? inference.backEdge(target) : undefined;
    results.push(target.returnType ?? inference.requireResult(target, expression, fail));
    effects.push(target.throws ?? assumed?.throws);
    return [name, target, selection];
  });
  expression.throws = joinThrows(...effects);
  const completions = expression.superTargets.map(([, target]) => target.returnCursorShapes);
  if (completions.every(Boolean)) expression.calledCursorShapes = distinctCompletionShapes(completions.flat());
  return joinTypes(results);
}
