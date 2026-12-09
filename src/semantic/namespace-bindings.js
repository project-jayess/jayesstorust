import { checkPrivateClass } from "./private-receiver.js";
import { knownMemberName } from "../ast/class-member-name.js";
import { nullable } from "./value-types.js";

function symbolMember(symbol, member, fail) {
  if (member.kind === "privateName") {
    return checkPrivateClass(symbol, member, fail) ? symbol.privateClassMembers.get(member.name) : undefined;
  }
  if (symbol?.classMembers) {
    const key = knownMemberName(member);
    for (let current = symbol; current; current = current.baseClass) {
      if (current.classMembers.has(key)) return current.classMembers.get(key);
    }
    return undefined;
  }
  return symbol?.namespace?.get(member.name);
}

export function callSymbol(symbols, callee, fail) {
  const symbol = symbols.get(callee.name);
  return callee.member ? symbolMember(symbol, callee.member, fail) : symbol;
}

export function readSymbolMember(symbol, member, fail) {
  if (!symbol?.classMembers && !symbol?.namespace) return undefined;
  const binding = symbolMember(symbol, member, fail);
  if (symbol.classMembers) {
    const name = knownMemberName(member);
    if (name === undefined) fail(member, "Static class members require a dot name or a string literal key");
    if (binding?.classRole === "staticMethod") return binding;
    if (!binding?.staticName) fail(member, `Class has no static field '${name}'`);
    if (binding.type === undefined) fail(member, `Cannot use static field '${name}' before its initializer`);
  } else if (!binding?.staticName) fail(member, `Namespace has no value export '${member.name}'`);
  return binding;
}

export function inferNamespaceMember({ object, member }, { symbols, shadows }) {
  if (shadows(object.name)) return undefined;
  const binding = symbolMember(symbols?.get(object.name), member);
  if (!binding?.staticName || binding.type === undefined) return undefined;
  return binding.computedKey ? nullable(binding.type) : binding.type;
}
