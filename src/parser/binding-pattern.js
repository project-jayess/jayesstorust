import { parseExpression } from "./expressions.js";

function entry(cursor, member, target, readValue) {
  return { member, target, fallback: cursor.consume("=") ? readValue(cursor) : null };
}

export function parseBindingPattern(cursor, assignment = false, readValue = parseExpression) {
  const { offset } = cursor.current;
  if (cursor.consume("[")) {
    const entries = [];
    let index = 0;
    while (!cursor.consume("]")) {
      if (cursor.consume("...")) {
        entries.push({ member: { restFrom: index }, target: parseLeaf(cursor, assignment, readValue), fallback: null });
        cursor.expect("]", "An array rest binding must be last");
        break;
      }
      if (cursor.consume(",")) {
        index++;
        continue;
      }
      const member = { offset: cursor.current.offset, subscript: { kind: "number", value: index++ } };
      entries.push(entry(cursor, member, parseBindingPattern(cursor, assignment, readValue), readValue));
      if (!cursor.consume(",")) {
        cursor.expect("]");
        break;
      }
    }
    return { kind: "arrayPattern", entries, offset };
  }
  if (cursor.consume("{")) {
    const entries = [];
    while (!cursor.consume("}")) {
      if (cursor.consume("...")) {
        entries.push({ member: { restFrom: 0 }, target: parseLeaf(cursor, assignment, readValue), fallback: null });
        cursor.expect("}", "An object rest binding must be last");
        break;
      }
      let member;
      let target;
      if (cursor.consume("[")) {
        const subscript = readValue(cursor);
        member = { subscript, offset: subscript.offset };
        cursor.expect("]");
        cursor.expect(":");
        target = parseBindingPattern(cursor, assignment, readValue);
      } else {
        member = cursor.identifier();
        target = cursor.consume(":") ? parseBindingPattern(cursor, assignment, readValue) : { ...member };
      }
      entries.push(entry(cursor, member, target, readValue));
      if (!cursor.consume(",")) {
        cursor.expect("}");
        break;
      }
    }
    return { kind: "objectPattern", entries, offset };
  }
  return parseLeaf(cursor, assignment, readValue);
}

function parseLeaf(cursor, assignment, readValue) {
  if (!assignment) return cursor.identifier();
  const target = readValue(cursor);
  const resumed = target.kind === "directYield" ? target.resumed : target;
  if (resumed.kind !== "identifier" && resumed.kind !== "member") {
    cursor.fail("Expected a binding or member assignment target");
  }
  return target;
}
