import { mutable, push, pop, join, length } from "jayess:array";
import { at, accept, expect, fail, name, peek, take } from "./cursor.js";
import { expression, expressionReader } from "./expression.js";
import { declare, leaveScope, temporary } from "./symbols.js";
import { declaration, initializedBinding, simpleStatement } from "./simple-statement.js";
import { endTarget, exitUnless, loopStatement, startLabeled, startLoop, transfer } from "./transfer-scope.js";
import { bindingHead, isBindingPattern } from "./binding-head.js";
import { patternBindings, patternDeclaration } from "./binding-pattern.js";
import { returnStatement } from "./control-boundary.js";
import { emitProtected } from "./emit-protected.js";
import { initializeLocal } from "./emit-local.js";
import { switchStatement } from "./switch-statement.js";
import { emitIteration } from "./emit-iteration.js";
import { readLabels } from "./statement-labels.js";
import { requireKnownKind } from "./value-kind.js";
import { addShape, expressionShape, rememberBodyStep } from "./shape-plan.js";
import { nextBodyBlock, supportedBodyStep } from "./body-shape-steps.js";
import { conditionExpression, inProducerCode, retainedExpression } from "./expression-ownership.js";

export function block(state) {
  return scopedBlock(state, false, "");
}

export function blockReader(state) {
  const current = state;
  return () => block(current);
}

function scopedBlock(state, handler, identifier) {
  expect(state.syntax, "{");
  return blockContents(state, handler, identifier);
}

export function openedBlock(state) {
  return blockContents(state, false, "");
}

function blockContents(state, handler, identifier) {
  const mark = length(state.locals);
  state.depth = state.depth + 1;
  const parts = mutable(["{\n"]);
  if (handler) {
    if (identifier === "") { push(parts, "drop(caught);\n"); }
    else { push(parts, join(["let ", declare(state, identifier, false), " = caught;\n"], "")); }
  }
  const readBlock = blockReader(state);
  const outerChecks = state.bodyChecks;
  var entry = outerChecks || (state.shapeFunction !== "" && state.depth === state.returnDepth && !state.generating);
  while (!accept(state.syntax, "}")) {
    const stops = at(state.syntax, "return") || at(state.syntax, "throw");
    if (state.shapeFunction !== "" && state.depth === state.returnDepth && stops) { state.directExit = true; }
    state.bodyChecks = entry;
    if (entry && !supportedBodyStep(state.syntax)) {
      rememberBodyStep(state, "opaque");
      entry = false;
      state.bodyChecks = false;
    }
    push(parts, statement(state, readBlock));
    if (stops) { entry = false; }
  }
  state.bodyChecks = outerChecks;
  leaveScope(state, mark);
  push(parts, "}\n");
  return join(parts, "");
}

function condition(state, readBlock) {
  expect(state.syntax, "(");
  const test = truthyExpression(state, readBlock);
  expect(state.syntax, ")");
  return test;
}

function truthyExpression(state, readBlock) {
  const mark = state.suspensions;
  return conditionExpression(state, mark, expression(state, 0, readBlock).code);
}

function controlledBody(state, readBlock) {
  if (at(state.syntax, "{")) { return block(state); }
  if (at(state.syntax, "var") || at(state.syntax, "const")) { fail(state.syntax, "A declaration body needs braces"); }
  return join(["{\n", statement(state, readBlock), "}\n"], "");
}

function guardedBody(state, readBlock, block) {
  const outer = state.bodyBlock;
  const checks = state.bodyChecks;
  state.bodyBlock = block;
  if (checks && !supportedBodyStep(state.syntax)) {
    rememberBodyStep(state, "opaque");
    state.bodyChecks = false;
  }
  const result = controlledBody(state, readBlock);
  state.bodyBlock = outer;
  state.bodyChecks = checks;
  return result;
}

function branch(state, readBlock) {
  expect(state.syntax, "(");
  const mark = state.suspensions;
  const condition = expression(state, 0, readBlock);
  expect(state.syntax, ")");
  const consequent = state.bodyChecks ? nextBodyBlock(state.shapes) : -1;
  const alternate = state.bodyChecks ? nextBodyBlock(state.shapes) : -1;
  rememberBodyStep(state, "if", expressionShape(state.shapes, condition), consequent, alternate);
  const test = conditionExpression(state, mark, condition.code);
  const yes = guardedBody(state, readBlock, consequent);
  if (!accept(state.syntax, "else")) { return join(["if ", test, " ", yes], ""); }
  const no = guardedBody(state, readBlock, alternate);
  return join(["if ", test, " ", yes, "else ", no], "");
}

function forEach(state, identifier, writable, readBlock, patternStart, mode, names) {
  const items = expression(state, 0, readBlock);
  if (mode === "awaitOf") { requireKnownKind(state.syntax, items.valueKind, "asyncIterator", "For-await-of"); }
  if (mode === "of" && items.valueKind === "asyncIterator") { fail(state.syntax, "Async iteration requires 'for await'"); }
  if (mode === "in" && patternStart >= 0) { fail(state.syntax, "For-in requires an identifier binding"); }
  expect(state.syntax, ")");
  const pattern = patternStart >= 0;
  const item = temporary(state);
  const bindings = pattern ? patternBindings(state, patternStart, item, writable, expressionReader(state, readBlock))
    : initializeLocal(declare(state, identifier, writable, mode === "in" ? "string" : ""), item, writable, inProducerCode(state));
  const loop = startLoop(state, false, names);
  const body = controlledBody(state, readBlock);
  endTarget(state);
  const input = mode === "in" ? join(["runtime::iteration_keys(", items.code, ")"], "") : items.code;
  return emitIteration(loop.label, input, item, bindings, body, mode === "awaitOf" ? temporary(state) : "");
}

function classicFor(state, initial, readBlock, names) {
  const test = at(state.syntax, ";") ? "true" : truthyExpression(state, readBlock);
  expect(state.syntax, ";");
  const update = simpleStatement(state, ")", readBlock);
  const target = startLoop(state, true, names);
  const body = controlledBody(state, readBlock);
  endTarget(state);
  return join(["{\n", initial, loopStatement(target, exitUnless(target, test), body, update), "}\n"], "");
}

function iterationClause(syntax, awaited) {
  if (accept(syntax, "of")) { return awaited ? "awaitOf" : "of"; }
  if (awaited) { fail(syntax, "Expected 'of' in for await"); }
  return accept(syntax, "in") ? "in" : "";
}

function forLoop(state, readBlock, names) {
  const awaited = accept(state.syntax, "await");
  if (awaited && !state.asynchronous) { fail(state.syntax, "for await requires an async function body"); }
  expect(state.syntax, "(");
  const mark = length(state.locals);
  state.depth = state.depth + 1;
  var code = "";
  if (at(state.syntax, "var") || at(state.syntax, "const")) {
    const writable = take(state.syntax).text === "var";
    if (isBindingPattern(state.syntax)) {
      const pattern = bindingHead(state.syntax);
      const mode = iterationClause(state.syntax, awaited);
      code = mode !== "" ? forEach(state, "", writable, readBlock, pattern.start, mode, names)
        : classicFor(state, patternDeclaration(state, pattern, writable, expressionReader(state, readBlock)), readBlock, names);
    } else {
      const identifier = name(state.syntax);
      const mode = iterationClause(state.syntax, awaited);
      code = mode !== "" ? forEach(state, identifier, writable, readBlock, -1, mode, names)
        : classicFor(state, initializedBinding(state, identifier, writable, readBlock), readBlock, names);
    }
  } else {
    if (awaited) { fail(state.syntax, "for await requires a loop binding"); }
    code = classicFor(state, simpleStatement(state, ";", readBlock), readBlock, names);
  }
  leaveScope(state, mark);
  return code;
}

function doWhile(state, readBlock, names) {
  const target = startLoop(state, true, names);
  const body = controlledBody(state, readBlock);
  endTarget(state);
  expect(state.syntax, "while");
  const test = condition(state, readBlock);
  expect(state.syntax, ";");
  return loopStatement(target, "", body, exitUnless(target, test));
}

function protectedBlock(state, handler, identifier) {
  push(state.boundaries, length(state.targets));
  const body = scopedBlock(state, handler, identifier);
  pop(state.boundaries);
  return body;
}

function tryStatement(state) {
  const syntax = state.syntax;
  const body = protectedBlock(state, false, "");
  var handler = "";
  if (accept(syntax, "catch")) {
    var identifier = "";
    if (accept(syntax, "(")) { identifier = name(syntax); expect(syntax, ")"); }
    handler = protectedBlock(state, true, identifier);
  }
  const cleanup = accept(syntax, "finally") ? protectedBlock(state, false, "") : "";
  if (handler === "" && cleanup === "") { fail(syntax, "Expected 'catch' or 'finally' after 'try'"); }
  return emitProtected(state, body, handler, cleanup);
}

function statement(state, readBlock) {
  const syntax = state.syntax;
  const names = readLabels(state);
  if (accept(syntax, "while")) {
    const test = condition(state, readBlock);
    const target = startLoop(state, false, names);
    const body = controlledBody(state, readBlock);
    endTarget(state);
    return join([target.label, ": while ", test, " ", body], "");
  }
  if (accept(syntax, "do")) { return doWhile(state, readBlock, names); }
  if (accept(syntax, "for")) { return forLoop(state, readBlock, names); }
  if (accept(syntax, "switch")) {
    const environment = state;
    const read = readBlock;
    return switchStatement(state, () => expression(environment, 0, read).code, () => statement(environment, read), names);
  }
  if (length(names) > 0) {
    if (at(syntax, "var") || at(syntax, "const")) { fail(syntax, "A labeled declaration needs braces"); }
    const target = startLabeled(state, names);
    const body = simpleControl(state, readBlock);
    endTarget(state);
    return join([target.label, ": {\n", body, "}\n"], "");
  }
  return simpleControl(state, readBlock);
}

function simpleControl(state, readBlock) {
  const syntax = state.syntax;
  if (at(syntax, "{")) { return block(state); }
  if (accept(syntax, "if")) { return branch(state, readBlock); }
  if (accept(syntax, "try")) { return tryStatement(state); }
  if (accept(syntax, "var")) { return declaration(state, true, readBlock); }
  if (accept(syntax, "const")) { return declaration(state, false, readBlock); }
  if (accept(syntax, "return")) {
    if (state.returnMode === "static") { fail(syntax, "A static initializer cannot return"); }
    if (accept(syntax, ";")) {
      if (state.shapeFunction !== "") {
        const shape = addShape(state.shapes, "value", "null");
        rememberBodyStep(state, "return", shape);
        push(state.returnShapes, shape);
      }
      return returnStatement(state, "V::Null");
    }
    if (state.returnMode === "constructor") { fail(syntax, "A class constructor cannot return a value"); }
    const mark = state.suspensions;
    const result = expression(state, 0, readBlock);
    expect(syntax, ";");
    if (state.shapeFunction !== "") {
      const shape = expressionShape(state.shapes, result);
      rememberBodyStep(state, "return", shape);
      push(state.returnShapes, shape);
    }
    return returnStatement(state, retainedExpression(state, mark, result.code));
  }
  if (at(syntax, "throw")) {
    const keyword = take(syntax);
    if (peek(syntax).line !== keyword.line) { fail(syntax, "Expected the throw value on the same line"); }
    const mark = state.suspensions;
    const result = expression(state, 0, readBlock);
    expect(syntax, ";");
    rememberBodyStep(state, "throw", expressionShape(state.shapes, result));
    return join(["runtime::raise(", retainedExpression(state, mark, result.code), ");\n"], "");
  }
  if (at(syntax, "break") || at(syntax, "continue")) {
    const keyword = take(syntax);
    const label = peek(syntax).kind === "word" && peek(syntax).line === keyword.line ? name(syntax) : "";
    expect(syntax, ";");
    return transfer(state, keyword.text, label);
  }
  return simpleStatement(state, ";", readBlock);
}
