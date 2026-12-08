import { parseBindingPattern } from "./binding-pattern.js";
import { parseExpression } from "./expressions.js";

export function parseSimpleStatement(cursor, terminator = ";", declarations = true, readValue = parseExpression) {
  const { text, offset } = cursor.current;
  let statement;
  if (text === "[" || text === "(") {
    const parenthesized = cursor.consume("(");
    const target = parseBindingPattern(cursor, true, readValue);
    if (target.kind !== "arrayPattern" && target.kind !== "objectPattern") {
      cursor.fail("Expected an array or object assignment pattern");
    }
    cursor.expect("=");
    const value = readValue(cursor);
    if (parenthesized) cursor.expect(")");
    statement = { kind: "patternAssignment", target, value };
  } else if (declarations && (text === "var" || text === "const")) {
    statement = readDeclarationValue(cursor, readDeclarationTarget(cursor, readValue), readValue);
  } else if (cursor.current.kind === "identifier" || text === "await" || text === "this" || text === "new") {
    const value = readValue(cursor);
    const target = value.kind === "directYield" ? value.resumed : value;
    if (target.kind === "call" || target.kind === "optionalCall" || target.kind === "await") {
      statement = { kind: "expression", value };
    } else {
      if (target.kind !== "identifier" && target.kind !== "member") cursor.fail("Expected an assignment or direct call");
      const operator = cursor.current.text;
      if (target.kind === "identifier" && (operator === "++" || operator === "--")) {
        cursor.advance();
        const value = { kind: "binary", operator: operator[0], left: { ...target }, right: { kind: "number", value: 1, offset }, offset };
        statement = { kind: "assignment", target, value };
      } else {
        cursor.expect("=");
        statement = { kind: "assignment", target: value, value: readValue(cursor) };
      }
    }
  } else {
    cursor.fail("Expected a statement");
  }
  cursor.expect(terminator);
  return { ...statement, offset };
}

export function readDeclarationTarget(cursor, readValue = parseExpression) {
  const { text, offset } = cursor.advance();
  const target = parseBindingPattern(cursor, false, readValue);
  const kind = target.kind === "identifier" ? "declaration" : "destructure";
  return { kind, target, mutable: text === "var", offset };
}

export function readDeclarationValue(cursor, declaration, readValue = parseExpression) {
  cursor.expect("=", "Expected a binding initializer");
  return { ...declaration, value: readValue(cursor) };
}
