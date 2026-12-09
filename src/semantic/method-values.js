import { classMethod } from "./class-declarations.js";
import { callSymbol } from "./namespace-bindings.js";
import { resolveDeclaredFunctionValue } from "./resolve-function-value.js";
import { knownMemberName } from "../ast/class-member-name.js";
import { nullable } from "./value-types.js";
import { classKeySelection } from "./class-computed-names.js";

export function instanceMethodValue(symbols, receiver, member) {
  const key = knownMemberName(member);
  if (member.kind === "privateName" || key === undefined) return undefined;
  return classMethod(symbols, receiver, member);
}

export function staticMethodValue(symbols, { object, member }) {
  if (member.kind === "privateName" || knownMemberName(member) === undefined) return undefined;
  const declaration = callSymbol(symbols, { ...object, member });
  return declaration?.classRole === "staticMethod" ? declaration : undefined;
}

export function resolveMethodValue(node, declaration, context, expected, receiver, writing) {
  if (node.member.superOwnerId) {
    if (writing) context.fail(node.member, "Cannot assign to a 'super' property");
    if (!declaration) context.fail(node.member, `Base class has no instance method '${knownMemberName(node.member)}'`);
  }
  if (!declaration) return undefined;
  if (writing) context.fail(node.member, `Cannot assign to method '${knownMemberName(node.member)}'`);
  const key = classKeySelection(declaration, knownMemberName(node.member), node.member, context);
  const type = resolveDeclaredFunctionValue(node, declaration, context, expected, receiver);
  if (!key) return type;
  node.classKey = { ...key, valueType: type };
  return nullable(type);
}
