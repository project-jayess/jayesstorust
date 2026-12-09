import { resolveDeclaredFunctionValue } from "./resolve-function-value.js";
import { superMembers } from "./super-members.js";
import { isNullableType, joinTypes, typeName } from "./value-types.js";
import { classKeySelection } from "./class-computed-names.js";
import { runtimeClassLookup } from "./runtime-class-lookup.js";
import { resolveRuntimeClassValue } from "./runtime-class-values.js";

export function resolveSuperMemberValue(expression, check, expected, writing, context) {
  const { object, member } = expression;
  const { fail, symbols, accessModuleState } = context;
  if (writing) fail(member, "Cannot assign to a 'super' property");
  const receiver = member.superOwnerId ? check(object) : undefined;
  const plan = runtimeClassLookup(symbols, object, receiver, member, "read");
  if (plan) return resolveRuntimeClassValue(expression, plan, check, expected, receiver, writing, context);
  const key = check(member.subscript);
  if (key !== "string") fail(member.subscript, `Super member keys require string values, got ${typeName(key)}`);
  const callable = isNullableType(expected) ? expected.inner : expected;
  expression.superValues = [];
  for (const [name, candidate] of superMembers(symbols, object.name, member)) {
    const selection = classKeySelection(candidate, name, member, context);
    if (candidate.classRole) {
      const value = { offset: member.offset };
      const type = resolveDeclaredFunctionValue(value, candidate, context, callable, receiver);
      expression.superValues.push({ name, type, selection, ...value });
    } else {
      if (candidate.type === undefined) fail(member, `Cannot use static field '${name}' before its initializer`);
      accessModuleState();
      expression.superValues.push({ name, type: candidate.type, staticBinding: candidate, selection });
    }
  }
  return joinTypes(["null", ...expression.superValues.map(({ type }) => type)]);
}

export function inferSuperMemberValue(node, context) {
  const { symbols } = context;
  if (!symbols) return undefined;
  const types = [];
  for (const [name, candidate] of superMembers(symbols, node.object.name, node.member)) {
    const member = { name, offset: node.member.offset, superOwnerId: node.member.superOwnerId };
    const type = candidate.classRole ? context.value?.({ ...node, member }) : candidate.type;
    if (type === undefined) return undefined;
    types.push(type);
  }
  return joinTypes(["null", ...types]);
}
