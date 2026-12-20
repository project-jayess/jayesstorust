import { startsAsyncPrefix } from "./async-body.js";
import { parseCallableBody } from "./callable-body.js";
import { parseParameters } from "./parameters.js";
import { instanceFieldReceiver } from "./instance-field-receiver.js";
import { declarePrivateMember, readClassMemberName, validatePrivateUses } from "./private-member.js";
import { readComputedClassMember } from "./computed-class-member.js";
import { readClassBase } from "./class-base.js";
import { classMemberNames } from "../ast/class-member-name.js";

export function parseClassDeclaration(cursor, readExpression, moduleId, classKeys, fragment) {
  const name = cursor.identifier();
  const header = cursor.current.offset;
  const base = readClassBase(cursor);
  const staticSuper = (base || fragment) && `#base-class-${name.offset}`;
  if (fragment) {
    fragment.name = name.name;
    fragment.header = header;
    fragment.base = base ? [base.name, base.member?.name].filter(Boolean).join(".") : "";
    fragment.bodyStart = cursor.current.offset + 1;
  }
  const previous = cursor.privateMemberScope;
  const classIdentity = { id: `${moduleId}:${name.offset}`, name: name.name };
  const privateScope = { ownerId: classIdentity.id, uses: [], declarations: new Map() };
  cursor.privateMemberScope = privateScope;
  try {
    const body = parseClassBody(cursor, name, readExpression, privateScope, staticSuper, fragment ? undefined : classKeys, fragment);
    return { ...body, classIdentity, base, staticSuper };
  } finally {
    cursor.privateMemberScope = previous;
  }
}

function parseClassBody(cursor, name, readExpression, privateScope, staticSuper, classKeys, fragment) {
  cursor.expect("{");
  const fields = [];
  const methods = [];
  const staticMethods = [];
  const staticInitializers = [];
  const memberKeys = [];
  const names = new Set();
  const staticNames = new Set();
  const staticReceiver = `#class-${name.offset}`;
  const staticContext = staticSuper ? { staticReceiver: staticSuper } : undefined;
  let constructor;
  while (cursor.current.text !== "}") {
    if (cursor.consume(";")) continue;
    const next = cursor.peek(1);
    const classSide = cursor.current.text === "static" &&
      (next.kind === "identifier" || next.kind === "privateName" || ["{", "*", "["].includes(next.text));
    if (classSide) cursor.advance();
    if (classSide && cursor.current.text === "{") {
      const { offset } = cursor.current;
      const body = withReceiver(cursor, staticReceiver, staticContext, () => cursor.functionBody());
      staticInitializers.push({ kind: "block", body, offset });
      continue;
    }
    const methodName = cursor.peek(1);
    const asynchronous = startsAsyncPrefix(cursor) &&
      (methodName.kind === "identifier" || methodName.kind === "privateName" || ["*", "["].includes(methodName.text));
    if (asynchronous) cursor.advance();
    const generator = cursor.consume("*");
    const computed = readComputedClassMember(cursor, readExpression, classKeys);
    const member = computed ? computed.member : readClassMemberName(cursor);
    if (computed) memberKeys.push(computed);
    if (member.kind === "privateName" && member.name === "#constructor") {
      cursor.failAt(member.offset, "A private member cannot be named '#constructor'");
    }
    const constructorMember = !classSide && !computed && member.name === "constructor";
    const isMethod = cursor.consume("(");
    if (member.kind === "privateName") {
      declarePrivateMember(privateScope, member, isMethod ? "method" : "field", classSide, cursor.failAt);
    } else {
      const members = classSide ? staticNames : names;
      for (const name of classMemberNames(member)) {
        if (members.has(name)) cursor.failAt(member.offset, `Duplicate class member '${name}'`);
        members.add(name);
      }
    }
    if (isMethod) {
      if (constructorMember && (asynchronous || generator)) {
        cursor.failAt(member.offset, "A class constructor must be synchronous and cannot yield");
      }
      const instanceContext = staticSuper ? { ownerId: privateScope.ownerId, canCallConstructor: constructorMember } : undefined;
      const method = withReceiver(cursor, classSide ? staticReceiver : "this", classSide ? staticContext : instanceContext, () => {
        const parameters = parseParameters(cursor);
        const body = parseCallableBody(cursor, parameters, member.offset, { asynchronous, generator });
        return { name: member, parameters, body };
      });
      if (classSide) staticMethods.push(method);
      else if (constructorMember) constructor = method;
      else methods.push(method);
      continue;
    }
    if (asynchronous || generator) cursor.fail("Expected '(' after the method name");
    if (constructorMember) cursor.failAt(member.offset, "A constructor must be a method");
    cursor.expect("=", "A class field requires an initializer");
    const value = withReceiver(cursor, classSide ? staticReceiver : instanceFieldReceiver,
      classSide ? staticContext : undefined, () => readExpression(cursor));
    if (classSide) staticInitializers.push({ kind: "field", key: member, value });
    else fields.push({ key: member, value });
    cursor.expect(";");
  }
  const closing = cursor.advance();
  if (fragment) fragment.bodyEnd = closing.offset;
  else validatePrivateUses(privateScope, cursor.failAt);
  return { name, fields, methods, constructor, staticReceiver, staticMethods, staticInitializers, memberKeys };
}

function withReceiver(cursor, receiver, staticSuper, read) {
  const previous = cursor.classReceiver;
  const previousSuper = cursor.classSuper;
  cursor.classReceiver = receiver;
  cursor.classSuper = staticSuper;
  try {
    return read();
  } finally {
    cursor.classReceiver = previous;
    cursor.classSuper = previousSuper;
  }
}
