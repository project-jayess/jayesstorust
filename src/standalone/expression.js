import { mutable, push, pop, join } from "jayess:array";
import { parseFloat } from "jayess:number";
import { peek, take, at, accept, expect, name, fail } from "./cursor.js";
import { local, isNamespace, moduleBinding } from "./symbols.js";
import { value, binding, globalBinding, textValue, numberValue, binary, unary, conditional } from "./rust-expression.js";
import { binaryKind, mergedKind, requireKnownKind } from "./value-kind.js";
import { literalEvidence, literalShape, recordLiteralEntry } from "./literal-shape.js";
import { aggregateLiteral, literalElement, literalField, literalSpread } from "./emit-aggregate-literal.js";
import { closureCallable, namedCallable, valueCall } from "./emit-call.js";
import { startsArrow, readArrowHead } from "./arrow-head.js";
import { startsAsyncArrow, startsAsyncFunction } from "./async-head.js";
import { openCapture, closeCapture } from "./capture-scope.js";
import { parameterArity, readParameters } from "./parameter-list.js";
import { moduleMember } from "./module-members.js";
import { emitCallableBody } from "./emit-callable-body.js";
import { readTemplate, startsTemplate } from "./template-expression.js";
import { readSceneMarkup } from "./scene-expression.js";
import { readArguments } from "./call-expression.js";
import { readAssetCall } from "./asset-expression.js";
import { packedAssetKind } from "./asset-plan.js";
import { readMember } from "./member-expression.js";
import { classValue, constructExpression, receiverExpression, superExpression } from "./class-expression.js";
import { aliasTextChoices, logicalTextChoices, mergeTextChoices } from "./text-choices.js";
import { observeWorkerEffect } from "./worker-effects.js";
import { requireRuntimeCrate } from "./runtime-crates.js";
import { suspendExpression } from "./expression-ownership.js";
import { isWorkerSpawn, readWorkerCall } from "./worker-call.js";
import { readWorkerBatch, workerBatchTarget } from "./worker-batch-call.js";
import { readYield, readReceive, emitCompletionCall, completionTarget, receiveTarget } from "./generator-expression.js";
import { addShape, closureShapeTarget } from "./shape-plan.js";
import { booleanShape } from "./shape-predicates.js";
import { observeExpressionEffect, retainExpressionEffects } from "./expression-effects.js";
import { callExpressionShape, choiceExpressionShape, invokedExpressionShape, joinExpressionShapes, nullComparisonShape,
  projectExpressionShape, tracksCallShape } from "./shape-expression.js";

function priority(op) {
  if (op === "??" || op === "||") { return 1; }
  if (op === "&&") { return 2; }
  if (op === "===" || op === "!==" || op === "==" || op === "!=") { return 3; }
  if (op === "<" || op === "<=" || op === ">" || op === ">=") { return 4; }
  if (op === "+" || op === "-") { return 5; }
  if (op === "*" || op === "/" || op === "%") { return 6; }
  if (op === "**") { return 7; }
  return 0;
}

export function expression(state, minimum, readBlock) {
  return parseExpression({ state, readBlock }, minimum);
}

export function expressionReader(state, readBlock) {
  const environment = state;
  const read = readBlock;
  return () => expression(environment, 0, read);
}

function parseExpression(context, minimum) {
  const state = context.state;
  const effects = state.expressionEffects;
  if (minimum === 0) {
    const asynchronous = startsAsyncArrow(state.syntax);
    if (asynchronous || startsArrow(state.syntax)) {
      if (asynchronous) { take(state.syntax); }
      const parameters = readArrowHead(state.syntax);
      return closure(context, parameters, asynchronous, true, false);
    }
  }
  var left = prefix(context);
  var next = peek(state.syntax);
  var level = priority(next.text);
  while (next.kind === "symbol" && level >= minimum && level > 0) {
    if (next.text === "**" && left.unaryBase) {
      fail(state.syntax, "Parenthesize a unary expression used as an exponentiation base");
    }
    const op = take(state.syntax).text;
    const right = parseExpression(context, op === "**" ? level : level + 1);
    const result = value(binary(op, left.code, right.code), binaryKind(state.syntax, op, left.valueKind, right.valueKind),
      false, false, -1, logicalTextChoices(op, left, right));
    left = op === "??" || op === "&&" || op === "||"
      ? joinExpressionShapes(state, result, left, right, op) : nullComparisonShape(state, result, left, right, op);
    next = peek(state.syntax);
    level = priority(next.text);
  }
  left = retainExpressionEffects(state, effects, left);
  if (minimum === 0 && accept(state.syntax, "?")) {
    const yes = parseExpression(context, 0);
    expect(state.syntax, ":");
    const no = parseExpression(context, 0);
    const count = yes.fixedCount === no.fixedCount ? yes.fixedCount : -1;
    const result = value(conditional(left.code, yes.code, no.code), mergedKind(yes.valueKind, no.valueKind), false, false, count,
      mergeTextChoices(yes.choices, no.choices));
    return choiceExpressionShape(state, result, left, yes, no);
  }
  return left;
}

function closure(context, parameters, asynchronous, expressionBody, generating) {
  const state = context.state;
  const target = closureShapeTarget(state.shapes);
  openCapture(state);
  const body = emitCallableBody(state, parameters, asynchronous,
    expressionReader(state, context.readBlock), context.readBlock, expressionBody, generating, target);
  const captures = closeCapture(state);
  const result = value(closureCallable(parameterArity(parameters), captures, body), "function");
  result.shape = addShape(state.shapes, "closure", "function", target);
  return result;
}

function prefix(context) {
  const state = context.state;
  const syntax = state.syntax;
  if (at(syntax, "yield")) { return readYield(state, expressionReader(state, context.readBlock), false); }
  if (at(syntax, "await")) {
    if (!state.asynchronous) { fail(syntax, "await requires an async function body"); }
    take(syntax);
    suspendExpression(state);
    observeExpressionEffect(state);
    const operand = prefix(context);
    requireKnownKind(syntax, operand.valueKind, "task", "await");
    const result = value(join(["runtime::await_task(", operand.code, ", \"await\").await"], ""), "", true);
    return projectExpressionShape(state, result, operand, "await");
  }
  if (at(syntax, "!") || at(syntax, "-") || at(syntax, "+")) {
    const op = take(syntax).text;
    const operand = prefix(context);
    if (op !== "!") { requireKnownKind(syntax, operand.valueKind, "number", "Unary arithmetic"); }
    const result = value(unary(op, operand.code), op === "!" ? "boolean" : "number", true);
    return op === "!" ? projectExpressionShape(state, result, operand, "not") : result;
  }
  const effects = state.expressionEffects;
  var item = retainExpressionEffects(state, effects, primary(context));
  while (at(syntax, ".") || at(syntax, "[") || at(syntax, "?.") || at(syntax, "(")) {
    const optional = accept(syntax, "?.");
    if (accept(syntax, "(")) {
      observeExpressionEffect(state);
      if (!optional || item.valueKind !== "null") {
        requireKnownKind(syntax, item.valueKind, "function", "Call");
      }
      const args = readArguments(syntax, moduleMember(), expressionReader(state, context.readBlock), false, item.shape >= 0);
      const result = value(valueCall(item.code, args.code, optional), "", false, item.optionalPath || optional);
      item = retainExpressionEffects(state, effects, invokedExpressionShape(state, result, item, args, optional));
    } else {
      item = readMember(state, item, optional, expressionReader(state, context.readBlock));
    }
  }
  if (startsTemplate(peek(syntax))) { fail(syntax, "Tagged template literals are unsupported"); }
  return item;
}

function bound(context, name, direct = false) {
  const state = context.state;
  const symbol = local(state, name);
  if (symbol.target !== "") { return binding(symbol); }
  const declared = moduleBinding(state, name);
  requireRuntimeCrate(state.native, declared, state.syntax);
  observeWorkerEffect(state.effects, declared);
  if (declared.kind === "global") {
    const result = globalBinding(declared, aliasTextChoices(state.textAliases, declared.target));
    if (!declared.writable) { result.shape = addShape(state.shapes, "global", "", declared.target); }
    return result;
  }
  if (declared.kind === "class") { return classValue(state.syntax, declared); }
  if (declared.kind === "function") {
    if (direct && accept(state.syntax, "(")) { return call(context, declared); }
    if (packedAssetKind(declared.target) !== "") { fail(state.syntax, "Packaged asset functions require a direct call"); }
    if (isWorkerSpawn(declared.target) || declared.target === workerBatchTarget) {
      fail(state.syntax, "Worker spawn requires a direct call");
    }
    if (declared.target === receiveTarget) { fail(state.syntax, "iterator.receive requires a direct call"); }
    const callable = value(namedCallable(declared), "function");
    callable.callTarget = declared.target;
    if (tracksCallShape(declared.target)) { callable.shape = addShape(state.shapes, "callable", "function", declared.target); }
    return callable;
  }
  const subject = direct && at(state.syntax, "(") ? "Unknown function '" : "Unknown binding '";
  fail(state.syntax, join([subject, name, "'"], ""));
  return value("");
}

function call(context, target) {
  const state = context.state;
  observeExpressionEffect(state);
  const read = expressionReader(state, context.readBlock);
  const asset = packedAssetKind(target.target);
  if (asset !== "") { return readAssetCall(state, target, read, asset); }
  if (target.target === receiveTarget) { return readReceive(state, read); }
  if (isWorkerSpawn(target.target)) { return readWorkerCall(state, target, read); }
  if (target.target === workerBatchTarget) { return readWorkerBatch(state, read); }
  const args = readArguments(state.syntax, target, read, true, target.target === completionTarget || tracksCallShape(target.target));
  if (target.target === completionTarget && args.count === 2 && !args.hasSpread) { return emitCompletionCall(state, args); }
  const code = args.count < 0 ? valueCall(namedCallable(target), args.code, false)
    : join([target.target, "(", args.code, ")"], "");
  return callExpressionShape(state, value(code, target.types.result), target.target, args);
}

function literal(context, record) {
  const state = context.state;
  const syntax = state.syntax;
  const parts = mutable([""]);
  pop(parts);
  const evidence = literalEvidence();
  const close = record ? "}" : "]";
  const kind = record ? "record" : "array";
  var count = record ? -1 : 0;
  while (!accept(syntax, close)) {
    if (accept(syntax, "...")) {
      const operand = parseExpression(context, 0);
      requireKnownKind(syntax, operand.valueKind, kind, "Literal spread");
      push(parts, literalSpread(operand.code, record));
      count = count < 0 || operand.fixedCount < 0 ? -1 : count + operand.fixedCount;
      evidence.complete = false;
    } else {
      const key = record ? (peek(syntax).kind === "string" ? take(syntax).text : name(syntax)) : "";
      const content = !record || accept(syntax, ":") ? parseExpression(context, 0) : bound(context, key);
      push(parts, record ? literalField(key, content.code) : literalElement(content.code));
      recordLiteralEntry(state.shapes, evidence, key, content, record);
      if (count >= 0) { count = count + 1; }
    }
    if (!accept(syntax, ",")) { expect(syntax, close); break; }
  }
  const result = value(aggregateLiteral(parts, record), kind, false, false, count);
  result.shape = literalShape(state.shapes, evidence, kind);
  return result;
}

function primary(context) {
  const state = context.state;
  const syntax = state.syntax;
  if (accept(syntax, "this")) { return receiverExpression(state); }
  if (accept(syntax, "super")) { return superExpression(state, expressionReader(state, context.readBlock)); }
  if (accept(syntax, "new")) { return constructExpression(state, expressionReader(state, context.readBlock)); }
  const asynchronous = startsAsyncFunction(syntax);
  if (asynchronous || at(syntax, "function")) {
    if (asynchronous) { take(syntax); }
    expect(syntax, "function");
    const generating = accept(syntax, "*");
    const parameters = readParameters(syntax);
    return closure(context, parameters, asynchronous, false, generating);
  }
  const item = peek(syntax);
  if (item.kind === "markupOpen") {
    const environment = context;
    return readSceneMarkup(syntax, expressionReader(state, context.readBlock), (tag = "") => bound(environment, tag));
  }
  if (item.kind === "number") {
    const number = parseFloat(item.text);
    if (number === null) { fail(syntax, "Expected a finite numeric literal"); }
    take(syntax);
    const result = value(numberValue(item.text), "number");
    result.shape = addShape(state.shapes, "value", "number", number === 0 ? "false" : "true");
    return result;
  }
  if (item.kind === "string") {
    const text = take(syntax).text;
    return value(textValue(text), "string", false, false, -1, mutable([text]));
  }
  if (startsTemplate(item)) { return readTemplate(syntax, expressionReader(state, context.readBlock)); }
  if (at(syntax, "true") || at(syntax, "false")) {
    const truth = take(syntax).text === "true";
    const result = value(truth ? "V::Bool(true)" : "V::Bool(false)", "boolean");
    result.shape = booleanShape(state.shapes, truth ? 1 : 0);
    return result;
  }
  if (accept(syntax, "null")) { return value("V::Null", "null"); }
  if (accept(syntax, "(")) {
    const inner = parseExpression(context, 0);
    expect(syntax, ")");
    inner.unaryBase = false;
    return inner;
  }
  if (accept(syntax, "[")) { return literal(context, false); }
  if (accept(syntax, "{")) { return literal(context, true); }
  const identifier = name(syntax);
  if (isNamespace(state, identifier)) {
    expect(syntax, ".");
    const memberName = accept(syntax, "default") ? "default" : name(syntax);
    const qualified = join([identifier, memberName], ".");
    return bound(context, qualified, true);
  }
  return bound(context, identifier, true);
}
