import { parseSimpleStatement } from "./simple-statement.js";
import { bindingTargets, declarationTargets } from "../ast/binding-targets.js";
import { parseGeneratorLoop } from "./generator-loop.js";
import { parseGeneratorTry } from "./generator-try.js";
import { generatorBody, generatorScopes } from "./generator-scopes.js";
import { parseGeneratorSwitch } from "./generator-switch.js";
import { parseGeneratorBranch } from "./generator-branch.js";
import { generatorBoundary } from "./generator-boundary.js";
import { parseGeneratorSuspension } from "./generator-suspension.js";
import { parseGeneratorValue } from "./generator-value.js";
import { splitGeneratorSuspensions } from "./generator-value-steps.js";
import { appendGeneratorPattern, lowerGeneratorPattern } from "./generator-pattern.js";
import { generatorStage } from "./generator-stage.js";
import {
  generatorLabelControls, isGeneratorLoop, nestedGeneratorControls,
  parseGeneratorTransfer, readGeneratorLabels, startsGeneratorLabel,
} from "./generator-controls.js";

function parseGeneratorChild(cursor, controls) {
  return parseGeneratorBody(cursor, [], { nested: true, controls, single: cursor.current.text !== "{" });
}

export function parseGeneratorBody(cursor, parameters, { nested = false, controls = {}, caseEnded, single = false } = {}) {
  const { offset } = cursor.current;
  if (!caseEnded && !single) cursor.expect("{");
  const scopes = generatorScopes();
  const { open, suspend } = scopes;
  const startsDeclaration = () => ["var", "const"].includes(cursor.current.text);
  const startsStatement = () => (cursor.current.kind === "identifier" && !startsGeneratorLabel(cursor))
    || ["var", "const", "[", "(", "new", "this", "super"].includes(cursor.current.text);
  const names = new Set(parameters.flatMap(({ pattern }) => [...bindingTargets(pattern)].map(({ target }) => target.name)));
  const patternBindings = [];
  const openScope = (prefix) => {
    let scope = open(prefix);
    while (!single && startsStatement()) {
      const statement = parseSimpleStatement(cursor, ";", true, parseGeneratorValue);
      for (const target of declarationTargets(statement)) {
        if (names.has(target.name)) cursor.failAt(target.offset, `Duplicate binding '${target.name}'`);
        names.add(target.name);
      }
      const pattern = lowerGeneratorPattern(statement, cursor.failAt);
      if (pattern) {
        patternBindings.push(...pattern.pendingBindings);
        scope = appendGeneratorPattern(scopes, pattern);
      }
      else {
        const suspensions = splitGeneratorSuspensions(statement);
        if (suspensions.length) {
          suspend(scope, suspensions);
          scope = open([statement]);
        } else scope.prefix.push(statement);
      }
    }
    return scope;
  };
  let scope = openScope([]);
  let statements = [];
  let parsed = false;
  while (!(single ? parsed : caseEnded ? caseEnded() : cursor.consume("}"))) {
    parsed = true;
    if (cursor.consume(";")) continue;
    const labels = readGeneratorLabels(cursor, controls);
    const token = cursor.current;
    if (labels.size && !isGeneratorLoop(token) && token.text !== "switch") {
      const body = parseGeneratorChild(cursor, generatorLabelControls(controls, labels, token.offset));
      scope.steps.push(generatorBoundary(token.offset, statements, body));
      statements = [];
      continue;
    }
    if (token.text === "break" || token.text === "continue") {
      const transfer = parseGeneratorTransfer(cursor, token, controls);
      scope.steps.push(generatorStage([...statements, transfer], token.offset, { completion: true }));
      statements = [];
      continue;
    }
    if (startsDeclaration()) {
      if (single) cursor.fail("A generator declaration in a control body requires braces");
      scope = openScope(statements);
      statements = [];
      continue;
    }
    if (startsStatement()) {
      const statement = parseSimpleStatement(cursor, ";", false, parseGeneratorValue);
      const pattern = lowerGeneratorPattern(statement, cursor.failAt);
      if (pattern) {
        scope = appendGeneratorPattern(scopes, pattern, statements);
        statements = [];
        continue;
      }
      const suspensions = splitGeneratorSuspensions(statement);
      if (suspensions.length) {
        scope = suspend(scope, suspensions, statements);
        statements = [];
      }
      statements.push(statement);
      continue;
    }
    if (cursor.consume("try")) {
      scope.steps.push(parseGeneratorTry(cursor, token.offset, statements, (bindings = []) =>
        parseGeneratorBody(cursor, bindings, { nested: true, controls })));
      statements = [];
      continue;
    }
    if (token.text === "{") {
      const body = parseGeneratorChild(cursor, controls);
      const block = { kind: "block", body, offset: token.offset };
      scope.steps.push(generatorStage([...statements, block], token.offset, { delegate: true }));
      statements = [];
      continue;
    }
    if (cursor.consume("if")) {
      scope.steps.push(...parseGeneratorBranch(cursor, token.offset, statements, () => parseGeneratorChild(cursor, controls)));
      statements = [];
      continue;
    }
    if (cursor.consume("switch")) {
      const armControls = nestedGeneratorControls(controls, token, labels);
      scope.steps.push(...parseGeneratorSwitch(cursor, token.offset, statements,
        (ended) => parseGeneratorBody(cursor, [], { nested: true, controls: armControls, caseEnded: ended })));
      statements = [];
      continue;
    }
    if (isGeneratorLoop(token)) {
      cursor.advance();
      const loopControls = nestedGeneratorControls(controls, token, labels);
      scope.steps.push(...parseGeneratorLoop(cursor, token, statements, () => parseGeneratorChild(cursor, loopControls)));
      statements = [];
      continue;
    }
    scope.steps.push(...parseGeneratorSuspension(cursor, token, statements));
    statements = [];
  }
  if (statements.length) scope.steps.push(generatorStage(statements, offset, { completion: true }));
  // Split bindings still shadow outer names from the start of this source block.
  scopes.scopes[0].pendingBindings = patternBindings;
  return generatorBody(scopes.scopes, offset, nested);
}

