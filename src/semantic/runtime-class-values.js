import { checkRuntimeMemberKey, resolveRuntimeKey } from "./runtime-class-lookup.js";
import { resolveDeclaredFunctionValue } from "./resolve-function-value.js";
import { isNullableType, joinTypes } from "./value-types.js";
import { selectedClassCandidates } from "../ast/runtime-class-key-source.js";

export function resolveRuntimeClassValue(node, plan, check, expected, receiver, writing, context) {
  const { member } = node;
  const { fail, accessModuleState } = context;
  checkRuntimeMemberKey(member, check, fail);
  const callable = isNullableType(expected) ? expected.inner : expected;
  const possible = selectedClassCandidates(plan.candidates, member);
  const candidates = writing ? possible.filter(({ slot, target }) => slot || target.staticName) : possible;
  if (writing && !candidates.length) fail(member, "Assigning a class member requires a field");
  const matches = candidates.map((candidate) => {
    const { slot, target } = candidate;
    const key = resolveRuntimeKey(candidate, member, context);
    if (slot) return { key, slot, type: slot.type };
    if (target.staticName) {
      if (target.type === undefined) fail(member, "Cannot use a static field before its initializer");
      accessModuleState();
      return { key, staticBinding: target, type: target.type };
    }
    const bound = { offset: member.offset };
    const type = resolveDeclaredFunctionValue(bound, target, context, callable, receiver);
    return { key, type, ...bound };
  });
  node.runtimeClassValue = { receiver: plan.receiver, matches };
  return joinTypes(["null", ...matches.map(({ type }) => type)]);
}
