import { parseNamedCall } from "./call-arguments.js";

export function readClassMemberName(cursor) {
  if (cursor.current.kind !== "privateName") return cursor.identifier();
  const { text: name, offset } = cursor.advance();
  return { kind: "privateName", name, offset };
}

export function readPrivateUse(cursor, access) {
  const member = readClassMemberName(cursor);
  const scope = cursor.privateMemberScope;
  if (!scope) cursor.failAt(member.offset, `Private member '${member.name}' requires a class scope`);
  member.ownerId = scope.ownerId;
  scope.uses.push({ member, access });
  return member;
}

export function parsePrivateAccess(cursor, receiver, readExpression, generator, offset) {
  const call = cursor.peek(1).text === "(";
  const member = readPrivateUse(cursor, call ? "call" : "read");
  if (cursor.consume("(")) return parseNamedCall(cursor, { ...receiver, member }, readExpression, generator, offset);
  return { kind: "member", object: receiver, member, offset };
}

export function validatePrivateUses({ uses, declarations }, failAt) {
  for (const { member, access } of uses) {
    const { name, offset } = member;
    const kind = declarations.get(name);
    if (!kind) failAt(offset, `Private member '${name}' is not declared in this class`);
    if (kind === "method" && access === "initializer") {
      failAt(offset, "Private methods require an initialized instance receiver");
    }
    if (kind === "method" && access !== "call") failAt(offset, "Private methods require a direct call");
  }
}
