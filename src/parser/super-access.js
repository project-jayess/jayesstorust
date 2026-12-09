import { parseNamedCall } from "./call-arguments.js";

export function parseSuperAccess(cursor, read, generator) {
  const { offset } = cursor.advance();
  const context = cursor.classSuper;
  if (!context) cursor.failAt(offset, "'super' requires a derived class member");
  const { staticReceiver, ownerId, canCallConstructor } = context;
  const object = { kind: "identifier", name: staticReceiver ?? "this", sourceName: "super", superReceiver: true, offset };
  if (cursor.consume("(")) {
    if (!canCallConstructor) cursor.failAt(offset, "'super()' requires a derived constructor");
    return { ...parseNamedCall(cursor, object, read, generator, offset), superConstructor: true };
  }

  let member;
  if (cursor.consume("[")) {
    const subscript = read(cursor);
    cursor.expect("]");
    member = { subscript, offset: subscript.offset, computedSuper: subscript.kind !== "string" };
  } else {
    cursor.expect(".", "Super requires a member name");
    if (cursor.current.kind === "privateName") {
      cursor.fail(`${staticReceiver ? "Static" : "Instance"} super requires a public member`);
    }
    member = cursor.identifier();
  }
  if (ownerId) member.superOwnerId = ownerId;
  return cursor.consume("(")
    ? parseNamedCall(cursor, { ...object, member, runtimeSuper: member.computedSuper }, read, generator, offset)
    : { kind: "member", object, member, offset };
}
