import { get, join, mutable } from "jayess:array";
import { accept, at, expect, fail, peek } from "./cursor.js";
import { value } from "./rust-expression.js";
import { addShape, expressionShape, shapeExample, unionShape } from "./shape-plan.js";
import { joinExpressionShapes, projectExpressionShape } from "./shape-expression.js";
import { retainedExpression, suspendExpression } from "./expression-ownership.js";

export const receiveTarget = "runtime::iterator_receive";
export const completionTarget = "runtime::iterator_completion";

function bareYield(syntax) {
  return at(syntax, ";") || at(syntax, ",") || at(syntax, ")") || at(syntax, "]") || at(syntax, "}");
}

export function readYield(state, read, receive) {
  const syntax = state.syntax;
  const line = peek(syntax).line;
  expect(syntax, "yield");
  if (!state.generating) { fail(syntax, "yield requires a generator body"); }
  if (!at(syntax, ";") && peek(syntax).line !== line) { fail(syntax, "Expected a yield value on the same line"); }
  const delegated = accept(syntax, "*");
  if (delegated && (receive || bareYield(syntax) || peek(syntax).line !== line)) {
    fail(syntax, "Expected an iterable after yield*");
  }
  const mark = state.suspensions;
  const item = bareYield(syntax) ? value("V::Null", "null") : read();
  const operand = retainedExpression(state, mark, item.code);
  suspendExpression(state);
  if (delegated) {
    if (item.valueKind === "asyncIterator" && !state.asynchronous) {
      fail(syntax, "Async delegation requires an async generator");
    }
    const result = value(join(["runtime::yield_from(&jayess_yield, ", operand, ", ",
      state.asynchronous ? "true" : "false", ").await"], ""));
    return projectExpressionShape(state, result, item, "delegate");
  }
  const call = join(["runtime::yield_item(&jayess_yield, ", operand, ", ", receive ? "true" : "false", ").await"], "");
  return value(call, receive ? "" : "null");
}

export function readReceive(state, read) {
  const syntax = state.syntax;
  if (!at(syntax, "yield")) { fail(syntax, "iterator.receive requires a yield expression first"); }
  const received = readYield(state, read, true);
  expect(syntax, ",");
  const example = read();
  accept(syntax, ",");
  expect(syntax, ")");
  const index = shapeExample(state.shapes, example);
  const result = value(join(["runtime::received_value(", received.code, ", ", example.code,
    ", JAYESS_VALUE_SHAPES[", index, "])"], ""));
  return joinExpressionShapes(state, result, example, value("V::Null", "null"));
}

export function emitCompletionCall(state, args) {
  const example = get(args.items, 1);
  const cursor = get(args.items, 0);
  if (example === null || cursor === null) { throw "Missing iterator completion arguments"; }
  const index = shapeExample(state.shapes, example);
  const result = value(join(["runtime::iterator_completion_shaped(", args.code, ", JAYESS_VALUE_SHAPES[", index, "])"], ""), "record");
  const plan = state.shapes;
  const completion = addShape(plan, "delegate", "", "", mutable([expressionShape(plan, cursor)]));
  const possible = unionShape(plan, mutable([completion, addShape(plan, "value", "null")]));
  result.shape = addShape(plan, "literal", "record", "", mutable([addShape(plan, "value", "boolean"), possible]),
    mutable(["done", "value"]));
  return result;
}
