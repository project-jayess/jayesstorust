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
  member.privateDeclaration = privateDeclaration(scope, member.name);
  scope.uses.push({ member, access });
  return member;
}

export function declarePrivateMember(scope, member, kind, classSide, failAt) {
  const declaration = privateDeclaration(scope, member.name);
  if (declaration.kind) failAt(member.offset, `Duplicate class member '${member.name}'`);
  declaration.kind = kind;
  declaration.classSide = classSide;
}

function privateDeclaration(scope, name) {
  // Uses and declarations share a descriptor, including forward references and saved operands.
  if (!scope.declarations.has(name)) scope.declarations.set(name, { ownerId: scope.ownerId });
  return scope.declarations.get(name);
}

export function parsePrivateAccess(cursor, receiver, readExpression, generator, offset) {
  const call = cursor.peek(1).text === "(";
  const member = readPrivateUse(cursor, call ? "call" : "read");
  if (cursor.consume("(")) return parseNamedCall(cursor, { ...receiver, member }, readExpression, generator, offset);
  return { kind: "member", object: receiver, member, offset };
}

export function validatePrivateUses({ uses }, failAt) {
  for (const { member, access } of uses) {
    const { name, offset } = member;
    const { kind, classSide } = member.privateDeclaration;
    if (!kind) failAt(offset, `Private member '${name}' is not declared in this class`);
    if (access === "initializer" || access === "initializerCall") {
      if (classSide) failAt(offset, `Private static member '${name}' requires its declaring class`);
    }
    if (kind === "method" && access !== "call" && access !== "initializerCall") {
      failAt(offset, "Private methods require a direct call");
    }
  }
}
