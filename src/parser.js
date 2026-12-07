import { createCursor } from "./parser/cursor.js";
import { parseExpression } from "./parser/expressions.js";
import { parseExportList, parseImport } from "./parser/module-syntax.js";
import { declarationTargets } from "./ast/binding-targets.js";
import { parseParameters } from "./parser/parameters.js";
import { parseFor, parseSwitch } from "./parser/control-flow.js";
import { parseSimpleStatement } from "./parser/simple-statement.js";
import { parseGeneratorBody } from "./parser/generator-body.js";
import { parseThrowStatement } from "./parser/throw-statement.js";
import { startsAsyncFunction, wrapAsyncBody } from "./parser/async-body.js";
import { parseCatchBinding } from "./parser/catch-binding.js";

export function parseModule(source, filename) {
  const cursor = createCursor(source, filename);
  cursor.functionBody = block;
  cursor.closure = () => {
    const asynchronous = startsAsyncFunction(cursor);
    const { offset } = cursor.advance();
    if (asynchronous) cursor.expect("function");
    const generator = cursor.consume("*");
    if (asynchronous && generator) cursor.fail("Async generators are unsupported");
    cursor.expect("(");
    const parameters = parseParameters(cursor);
    const body = generator ? parseGeneratorBody(cursor, parameters) : block();
    return { kind: "closure", offset, parameters,
      body: asynchronous ? wrapAsyncBody(cursor, body, parameters, offset) : body };
  };
  const functions = [];
  const imports = [];
  const exports = [];
  const initializers = [];
  while (cursor.current.kind !== "end") {
    if (cursor.consume("import")) {
      imports.push(parseImport(cursor));
      continue;
    }
    const exported = cursor.consume("export");
    if (exported && (cursor.current.text === "{" || cursor.current.text === "*")) {
      exports.push(parseExportList(cursor));
      continue;
    }
    const defaultExport = exported && cursor.consume("default");
    if (exported && !defaultExport && ["var", "const"].includes(cursor.current.text)) {
      const declaration = statement();
      initializers.push(declaration);
      exports.push({ bindings: declarationTargets(declaration).map((name) => ({ original: name, alias: name })) });
      continue;
    }
    const asyncDeclaration = startsAsyncFunction(cursor);
    if (!exported && cursor.current.text !== "function" && !asyncDeclaration) {
      initializers.push(statement());
      continue;
    }
    if (asyncDeclaration) cursor.advance();
    cursor.expect("function", "Expected a top-level function declaration");
    const generator = cursor.consume("*");
    if (asyncDeclaration && generator) cursor.fail("Async generators are unsupported");
    const name = defaultExport && cursor.current.text === "("
      ? { name: null, offset: cursor.current.offset }
      : cursor.identifier();
    cursor.expect("(");
    const parameters = parseParameters(cursor);
    const body = generator ? parseGeneratorBody(cursor, parameters) : block();
    const fn = { name, parameters, body: asyncDeclaration ? wrapAsyncBody(cursor, body, parameters, name.offset) : body };
    functions.push(fn);
    if (exported) exports.push({ fn, name: defaultExport ? "default" : name.name, offset: name.offset });
  }
  return { functions, imports, exports, initializers };

  function block() {
    cursor.expect("{");
    const body = [];
    while (!cursor.consume("}")) body.push(statement());
    return body;
  }

  function statement() {
    const { text, offset } = cursor.current;
    if (text === "yield") cursor.fail("Yield is only supported as a direct statement in a generator declaration");
    if (text === "{") return { kind: "block", body: block(), offset };
    if (cursor.consume("if")) {
      cursor.expect("(");
      const condition = parseExpression(cursor);
      cursor.expect(")");
      const consequent = block();
      let alternate = null;
      if (cursor.consume("else")) {
        alternate = cursor.current.text === "if" ? [statement()] : block();
      }
      return { kind: "if", condition, consequent, alternate, offset };
    }
    if (cursor.consume("while")) {
      cursor.expect("(");
      const condition = parseExpression(cursor);
      cursor.expect(")");
      return { kind: "while", condition, body: block(), offset };
    }
    if (cursor.consume("for")) return parseFor(cursor, block, offset);
    if (cursor.consume("switch")) return parseSwitch(cursor, statement, offset);
    if (cursor.consume("do")) {
      const body = block();
      cursor.expect("while");
      cursor.expect("(");
      const condition = parseExpression(cursor);
      cursor.expect(")");
      cursor.expect(";");
      return { kind: "doWhile", condition, body, offset };
    }
    if (text === "break" || text === "continue") {
      cursor.advance();
      cursor.expect(";");
      return { kind: text, offset };
    }
    if (cursor.consume("throw")) {
      return parseThrowStatement(cursor, { text, offset });
    }
    if (cursor.consume("try")) {
      const body = block();
      let handler;
      if (cursor.consume("catch")) {
        const target = parseCatchBinding(cursor);
        handler = block();
        if (target) handler.unshift({
          kind: "declaration", mutable: false, target, value: { kind: "caughtMessage", offset: target.offset }, offset: target.offset,
        });
      }
      const cleanup = cursor.consume("finally") ? block() : undefined;
      if (!handler && !cleanup) cursor.fail("Expected 'catch' or 'finally' after the try block");
      return { kind: "try", body, handler, cleanup, offset };
    }
    if (cursor.consume("return")) {
      if (cursor.consume(";")) return { kind: "return", value: { kind: "null", offset }, offset };
      if (/[\r\n\u2028\u2029]/u.test(source.slice(offset, cursor.current.offset))) {
        cursor.fail("Expected an expression on the same line as 'return'");
      }
      const value = parseExpression(cursor);
      cursor.expect(";");
      return { kind: "return", value, offset };
    }
    return parseSimpleStatement(cursor);
  }
}
