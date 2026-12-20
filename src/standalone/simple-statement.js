import { join } from "jayess:array";
import { at, accept, expect, fail, name, take } from "./cursor.js";
import { expression, expressionReader } from "./expression.js";
import { declare } from "./symbols.js";
import { bindingHead, isBindingPattern } from "./binding-head.js";
import { patternDeclaration } from "./binding-pattern.js";
import { initializeLocal } from "./emit-local.js";
import { requireKnownKind } from "./value-kind.js";
import { expressionShape, invalidateBindingShape, recordShapeAssignment, rememberBodyStep, storedExpressionShape } from "./shape-plan.js";
import { rememberBodyExpression } from "./body-shape-steps.js";
import { discardedExpression, inProducerCode, retainedExpression, scopedStatement } from "./expression-ownership.js";

export function initializedBinding(state, identifier, writable, readBlock) {
  expect(state.syntax, "=");
  const mark = state.suspensions;
  const source = expression(state, 0, readBlock);
  expect(state.syntax, ";");
  const shape = storedExpressionShape(state.shapes, expressionShape(state.shapes, source), writable, state.shapeFunction);
  rememberBodyStep(state, "bind", shape);
  const target = declare(state, identifier, writable, source.valueKind, source.fixedCount, source.classId, shape);
  return initializeLocal(target, retainedExpression(state, mark, source.code, false), writable, inProducerCode(state));
}

export function declaration(state, writable, readBlock) {
  if (isBindingPattern(state.syntax)) {
    rememberBodyStep(state, "forget");
    return patternDeclaration(state, bindingHead(state.syntax), writable, expressionReader(state, readBlock));
  }
  return initializedBinding(state, name(state.syntax), writable, readBlock);
}

function assignment(state, left, right) {
  if (!left.writable) { fail(state.syntax, "Expected a mutable assignment target"); }
  if (left.slot !== "") {
    invalidateBindingShape(state.shapes, left.shape);
    return join([left.slot, ".write(", right, ");\n"], "");
  }
  if (left.global !== "") { return join(["runtime::set_global(&", left.global, ", ", right, ");\n"], ""); }
  if (left.owner !== "") {
    return join(["runtime::write_private(", left.receiver, ", &", left.owner, ", ", left.key, ", ", right, ");\n"], "");
  }
  return join(["runtime::write(", left.receiver, ", ", left.key, ", ", right, ");\n"], "");
}

function update(state, left, sign) {
  if (left.slot === "" && left.global === "") { fail(state.syntax, "Expected a mutable binding for an update"); }
  const right = join(["V::Number(runtime::number(&", left.code, ") ", sign, " 1.0)"], "");
  return assignment(state, left, right);
}

export function simpleStatement(state, end, readBlock) {
  const syntax = state.syntax;
  if (accept(syntax, end)) { return ""; }
  const mark = state.suspensions;
  const left = expression(state, 0, readBlock);
  if (accept(syntax, "=")) {
    const rightMark = state.suspensions;
    const right = expression(state, 0, readBlock);
    if (left.receiver !== "") {
      requireKnownKind(syntax, right.valueKind, left.valueKind, "Class field assignment");
      recordShapeAssignment(state, left, right);
    } else { rememberBodyExpression(state, right); }
    expect(syntax, end);
    if (left.slot !== "") {
      return assignment(state, left, retainedExpression(state, rightMark, right.code, false));
    }
    return scopedStatement(state, mark, assignment(state, left, right.code));
  }
  if (at(syntax, "++") || at(syntax, "--")) {
    const sign = take(syntax).text === "++" ? "+" : "-";
    expect(syntax, end);
    return update(state, left, sign);
  }
  expect(syntax, end);
  rememberBodyExpression(state, left);
  return discardedExpression(state, mark, left.code);
}
