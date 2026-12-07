import { parseExpression } from "./expressions.js";

function entry(cursor, member, target) {
  return { member, target, fallback: cursor.consume("=") ? parseExpression(cursor) : null };
}

export function parseBindingPattern(cursor, assignment = false) {
  const { offset } = cursor.current;
  if (cursor.consume("[")) {
    const entries = [];
    let index = 0;
    while (!cursor.consume("]")) {
      if (cursor.consume("...")) {
        entries.push({ member: { restFrom: index }, target: parseLeaf(cursor, assignment), fallback: null });
        cursor.expect("]", "An array rest binding must be last");
        break;
      }
      if (cursor.consume(",")) {
        index++;
        continue;
      }
      const member = { offset: cursor.current.offset, subscript: { kind: "number", value: index++ } };
      entries.push(entry(cursor, member, parseBindingPattern(cursor, assignment)));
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
        entries.push({ member: { restFrom: 0 }, target: parseLeaf(cursor, assignment), fallback: null });
        cursor.expect("}", "An object rest binding must be last");
        break;
      }
      let member;
      let target;
      if (cursor.consume("[")) {
        const subscript = parseExpression(cursor);
        member = { subscript, offset: subscript.offset };
        cursor.expect("]");
        cursor.expect(":");
        target = parseBindingPattern(cursor, assignment);
      } else {
        member = cursor.identifier();
        target = cursor.consume(":") ? parseBindingPattern(cursor, assignment) : { ...member };
      }
      entries.push(entry(cursor, member, target));
      if (!cursor.consume(",")) {
        cursor.expect("}");
        break;
      }
    }
    return { kind: "objectPattern", entries, offset };
  }
  return parseLeaf(cursor, assignment);
}

function parseLeaf(cursor, assignment) {
  if (!assignment) return cursor.identifier();
  const target = parseExpression(cursor);
  if (target.kind !== "identifier" && target.kind !== "member") {
    cursor.fail("Expected a binding or member assignment target");
  }
  return target;
}
