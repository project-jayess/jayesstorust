import { instanceFieldLocal } from "../ast/lower-class-fields.js";
import { parseNamedCall } from "./call-arguments.js";
import { readPrivateUse } from "./private-member.js";

export const instanceFieldReceiver = Symbol("instance field initializer receiver");

export function parseInstanceFieldRead(cursor, offset, readExpression, generator) {
  const member = readFieldName(cursor, readExpression);
  const local = {
    ...instanceFieldLocal(member), initializerField: member.name, initializerMember: member, sourceName: `this.${member.name}`,
  };
  return cursor.consume("(") ? parseNamedCall(cursor, local, readExpression, generator, offset) : local;
}

function readFieldName(cursor, readExpression) {
  if (cursor.consume("[")) {
    const key = readExpression(cursor);
    cursor.expect("]");
    if (key.kind !== "string") cursor.failAt(key.offset, "Indexed instance field initializers require a string literal key");
    return { kind: "identifier", name: key.value, offset: key.offset };
  }
  cursor.expect(".", "Use 'this.field' to read an earlier instance field in an initializer");
  if (cursor.current.kind !== "privateName") return cursor.identifier();
  return readPrivateUse(cursor, cursor.peek(1).text === "(" ? "initializerCall" : "initializer");
}
