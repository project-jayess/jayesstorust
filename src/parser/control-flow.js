import { parseExpression } from "./expressions.js";
import { parseSimpleStatement, readDeclarationTarget, readDeclarationValue } from "./simple-statement.js";

export function parseFor(cursor, block, offset, {
  readCondition = parseExpression, readHeaderValue = parseExpression, readIterable = parseExpression,
  allowAwait = true,
} = {}) {
  const asynchronous = cursor.consume("await");
  if (asynchronous && !allowAwait) cursor.fail("For-await-of requires an async body");
  cursor.expect("(");
  let initializer;
  if (["var", "const"].includes(cursor.current.text)) {
    const declaration = readDeclarationTarget(cursor, readHeaderValue);
    if (["in", "of"].includes(cursor.current.text)) {
      const { text } = cursor.advance();
      if (asynchronous && text !== "of") cursor.fail("For-await requires an of clause");
      const mode = asynchronous ? "awaitOf" : text;
      const iterable = readIterable(cursor);
      cursor.expect(")");
      const value = { kind: "iterationValue", offset };
      const body = [{ ...declaration, value }, { kind: "block", body: block(), offset }];
      return { kind: "forEach", mode, iterable, body, offset, value };
    }
    if (asynchronous) cursor.fail("For-await requires an of clause");
    initializer = [readDeclarationValue(cursor, declaration, readHeaderValue)];
    cursor.expect(";");
  } else {
    if (asynchronous) cursor.fail("For-await requires a const or var binding");
    initializer = cursor.consume(";") ? [] : [parseSimpleStatement(cursor, ";", false, readHeaderValue)];
  }
  const condition = cursor.current.text === ";" ? { kind: "boolean", value: true, offset } : readCondition(cursor);
  cursor.expect(";");
  const update = cursor.consume(")") ? [] : [parseSimpleStatement(cursor, ")", false, readHeaderValue)];
  const loop = { kind: "for", condition, update, body: block(), offset };
  return { kind: "block", body: [...initializer, loop], offset };
}

export function parseSwitch(cursor, statement, offset, caseBody, readValue = parseExpression) {
  cursor.expect("(");
  const discriminant = readValue(cursor);
  cursor.expect(")");
  cursor.expect("{");
  const cases = [];
  let hasDefault = false;
  while (!cursor.consume("}")) {
    let label = null;
    if (cursor.consume("case")) label = readValue(cursor);
    else {
      cursor.expect("default", "Expected 'case' or 'default' in switch");
      if (hasDefault) cursor.fail("A switch can contain only one default");
      hasDefault = true;
    }
    cursor.expect(":");
    const ended = () => ["case", "default", "}"].includes(cursor.current.text);
    const body = caseBody ? caseBody(ended) : [];
    if (!caseBody) while (!ended()) body.push(statement());
    cases.push({ label, body });
  }
  return { kind: "switch", discriminant, cases, offset };
}
