import { isNullableType, isScalarStorage, joinTypes, sameAsyncIteratorLayout, sameCallableTaskLayout, sameIteratorElement, sameTaskSignature, sameType } from "./value-types.js";
import { checkMemberRead } from "./member-read-layout.js";
import { checkOptional } from "./check-optional.js";
import { probeProjection } from "./probe-projection.js";
import { arithmeticOperators, orderingOperators } from "./numeric-operators.js";
import { canSeedCallableResult } from "./callable-argument.js";
import { inferAggregateShape, inferValueType, mergeConditionalAggregateEvidence } from "./infer-aggregate-shape.js";
import { inferNamespaceMember } from "./namespace-bindings.js";
import { inferSuperMemberValue } from "./super-member-value.js";

const comparisons = new Set(["==", "!=", "===", "!==", ...orderingOperators]);
const aggregates = new Set(["array", "record", "spreadArray", "recordConstruction"]);

export function inferExpressionShape(node, context) {
  return inferValueType(inferShape(node, context));
}

function inferShape(node, context) {
  const infer = (child) => inferExpressionShape(child, context);
  const guarded = (child, condition, truth) => inferExpressionShape(child, context.guardedScope?.(condition, truth) ?? context);
  if (node.readsInput) return "generatorResumePayload";
  if (isScalarStorage(node.kind)) return node.kind;
  if (node.kind === "caughtMessage") return node.type ?? "string";
  if (node.kind === "template") return "string";
  if (node.kind === "argument" || node.kind === "spreadSlot") return node.type;
  if (node.kind === "asyncTask") {
    const result = context.asyncResult?.(node.closure);
    return result === undefined ? undefined : { kind: "asyncTask", result };
  }
  if (node.kind === "await") {
    const task = infer(node.operand);
    return task?.kind === "asyncTask" ? task.result : undefined;
  }
  if (node.kind === "asyncYield" && !node.delegate) return "null";
  if (node.kind === "iterationValue") return context.iterationType?.(node);
  if (node.kind === "identifier" && !node.member) {
    return context.shadows(node.name) ? context.lookup(node.name) : context.value?.(node);
  }
  if (node.kind === "closure") return context.value?.(node);
  if (node.kind === "call") return context.call(node);
  if (node.kind === "member" && node.member.computedSuper) return inferSuperMemberValue(node, context);
  if (node.kind === "optionalCall" && context.recursiveEvidence) {
    return probeProjection((unknown) => checkOptional({ ...node }, infer, unknown, { acceptsArgument: canSeedCallableResult }));
  }
  if (node.kind === "optionalMember") {
    const callable = context.value?.(node);
    if (callable) return callable;
  }
  if (node.kind === "member" || node.kind === "optionalMember" || node.kind === "optionalCall") {
    return probeProjection((unknown) => {
      const member = { ...node.member };
      if (node.kind !== "member") {
        return checkOptional({ ...node, member }, (child) => infer(child) ?? unknown(), unknown);
      }
      return inferNamespaceMember(node, context) ?? context.value?.(node)
        ?? checkMemberRead({ ...node, member }, infer(node.object), infer, unknown);
    });
  }
  if (aggregates.has(node.kind)) {
    return inferAggregateShape(node, infer, context.partialAggregates);
  }
  if (node.kind === "unary") return node.operator === "!" ? "boolean" : "number";
  if (node.kind === "binary") {
    if (comparisons.has(node.operator)) return "boolean";
    if (arithmeticOperators.has(node.operator)) return "number";
    const left = infer(node.left);
    if (node.operator === "&&" || node.operator === "||") {
      const right = guarded(node.right, node.left, node.operator === "&&");
      if (sameType(left, right)) return left;
      if (sameIteratorElement(left, right) || sameAsyncIteratorLayout(left, right) ||
          sameTaskSignature(left, right) || sameCallableTaskLayout(left, right)) {
        return joinTypes([left, right]);
      }
      // Logical operands must have the same type when the body is checked.
      if (context.recursiveEvidence && (left === undefined || right === undefined)) return left ?? right;
      return undefined;
    }
    if (node.operator === "??") {
      // A known fallback can seed a shape while a recursive left operand is unresolved.
      if (left === undefined) return context.recursiveEvidence ? infer(node.right) : undefined;
      if (left !== "null" && !isNullableType(left)) return left;
      const right = infer(node.right);
      if (right !== undefined) return left === "null" ? right : joinTypes([left.inner, right]);
      // Replay checks the fallback once the recursive result has a shape.
      if (context.recursiveEvidence && isNullableType(left)) return left.inner;
    }
  }
  if (node.kind === "conditional") {
    const yes = guarded(node.consequent, node.condition, true);
    const no = guarded(node.alternate, node.condition, false);
    if (yes !== undefined && no !== undefined) {
      const merged = context.recursiveEvidence ? mergeConditionalAggregateEvidence(yes, no) : undefined;
      return merged ?? joinTypes([yes, no]);
    }
    // A known branch can seed a containing shape during recursive replay.
    if (context.recursiveEvidence) return yes ?? no;
  }
  return undefined;
}
