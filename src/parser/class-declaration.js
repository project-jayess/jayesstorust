import { startsAsyncPrefix } from "./async-body.js";
import { parseCallableBody } from "./callable-body.js";
import { parseParameters } from "./parameters.js";
import { instanceFieldReceiver } from "./instance-field-receiver.js";
import { readClassMemberName, validatePrivateUses } from "./private-member.js";

export function parseClassDeclaration(cursor, readExpression, moduleId) {
  const name = cursor.identifier();
  if (cursor.current.text === "extends") cursor.fail("Class inheritance is unsupported");
  const previous = cursor.privateMemberScope;
  const classIdentity = { id: `${moduleId}:${name.offset}`, name: name.name };
  const privateScope = { ownerId: classIdentity.id, uses: [], declarations: new Map() };
  cursor.privateMemberScope = privateScope;
  try {
    return { ...parseClassBody(cursor, name, readExpression, privateScope), classIdentity };
  } finally {
    cursor.privateMemberScope = previous;
  }
}

function parseClassBody(cursor, name, readExpression, privateScope) {
  cursor.expect("{");
  const fields = [];
  const methods = [];
  const staticMethods = [];
  const staticInitializers = [];
  const names = new Set();
  const staticNames = new Set();
  const staticReceiver = `#class-${name.offset}`;
  let constructor;
  while (!cursor.consume("}")) {
    if (cursor.consume(";")) continue;
    const next = cursor.peek(1);
    const classSide = cursor.current.text === "static" &&
      (next.kind === "identifier" || next.kind === "privateName" || next.text === "{" || next.text === "*");
    if (classSide) cursor.advance();
    if (classSide && cursor.current.text === "{") {
      const { offset } = cursor.current;
      const body = withReceiver(cursor, staticReceiver, () => cursor.functionBody());
      staticInitializers.push({ kind: "block", body, offset });
      continue;
    }
    const methodName = cursor.peek(1);
    const asynchronous = startsAsyncPrefix(cursor) &&
      (methodName.kind === "identifier" || methodName.kind === "privateName" || methodName.text === "*");
    if (asynchronous) cursor.advance();
    const generator = cursor.consume("*");
    if (asynchronous && generator) cursor.fail("Async generators are unsupported");
    const member = readClassMemberName(cursor);
    if (member.kind === "privateName" && classSide) cursor.failAt(member.offset, "Private static members are unsupported");
    if (member.name === "#constructor") cursor.failAt(member.offset, "A private member cannot be named '#constructor'");
    const members = classSide ? staticNames : names;
    if (members.has(member.name)) cursor.failAt(member.offset, `Duplicate class member '${member.name}'`);
    members.add(member.name);
    if (cursor.consume("(")) {
      if (member.kind === "privateName") privateScope.declarations.set(member.name, "method");
      if (!classSide && member.name === "constructor" && (asynchronous || generator)) {
        cursor.failAt(member.offset, "A class constructor must be synchronous and cannot yield");
      }
      const method = withReceiver(cursor, classSide ? staticReceiver : "this", () => {
        const parameters = parseParameters(cursor);
        const body = parseCallableBody(cursor, parameters, member.offset, { asynchronous, generator });
        return { name: member, parameters, body };
      });
      if (classSide) staticMethods.push(method);
      else if (member.name === "constructor") constructor = method;
      else methods.push(method);
      continue;
    }
    if (asynchronous || generator) cursor.fail("Expected '(' after the method name");
    if (member.kind === "privateName") privateScope.declarations.set(member.name, "field");
    if (!classSide && member.name === "constructor") cursor.failAt(member.offset, "A constructor must be a method");
    cursor.expect("=", "A class field requires an initializer, and class members must use simple names");
    const value = withReceiver(cursor, classSide ? staticReceiver : instanceFieldReceiver, () => readExpression(cursor));
    if (classSide) staticInitializers.push({ kind: "field", key: member, value });
    else fields.push({ key: member, value });
    cursor.expect(";");
  }
  validatePrivateUses(privateScope, cursor.failAt);
  return { name, fields, methods, constructor, staticReceiver, staticMethods, staticInitializers };
}

function withReceiver(cursor, receiver, read) {
  const previous = cursor.classReceiver;
  cursor.classReceiver = receiver;
  try {
    return read();
  } finally {
    cursor.classReceiver = previous;
  }
}
