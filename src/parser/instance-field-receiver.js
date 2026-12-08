import { instanceFieldLocal } from "../ast/lower-class-fields.js";
import { parseNamedCall } from "./call-arguments.js";
import { readPrivateUse } from "./private-member.js";

export const instanceFieldReceiver = Symbol("instance field initializer receiver");

export function parseInstanceFieldRead(cursor, offset, readExpression, generator) {
  cursor.expect(".", "Use 'this.field' to read an earlier instance field in an initializer");
  const member = cursor.current.kind === "privateName" ? readPrivateUse(cursor, "initializer") : cursor.identifier();
  const local = { ...instanceFieldLocal(member), initializerField: member.name, sourceName: `this.${member.name}` };
  return cursor.consume("(") ? parseNamedCall(cursor, local, readExpression, generator, offset) : local;
}
