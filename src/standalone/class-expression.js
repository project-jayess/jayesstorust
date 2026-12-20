import { join, length, mutable, push } from "jayess:array";
import { accept, ahead, at, expect, fail, name } from "./cursor.js";
import { isNamespace, local, moduleBinding } from "./symbols.js";
import { binding, value } from "./rust-expression.js";
import { readArguments } from "./call-expression.js";
import { memberKey, readSubscript } from "./member-expression.js";
import { observeWorkerEffect } from "./worker-effects.js";
import { addShape, expressionShape, shapeIds } from "./shape-plan.js";
import { observeExpressionEffect } from "./expression-effects.js";

export function classValue(state, target) {
  if (!at(state, ".") && !at(state, "[")) {
    fail(state, join(["Use 'new' to construct class '", target.name, "' or select a static member"], ""));
  }
  const receiver = value(join(["runtime::class_value(&", target.target, ")"], ""), "class");
  receiver.classId = target.target;
  return receiver;
}

export function receiverExpression(state) {
  const syntax = state.syntax;
  if (state.classOwner === "") { fail(syntax, "'this' requires a class receiver"); }
  if (!state.receiverReady) { fail(syntax, "Cannot use 'this' or 'super' before the base constructor"); }
  if (state.fieldReceiver) {
    if (length(state.captures) > 0) { fail(syntax, "An instance field initializer cannot capture 'this'"); }
    if (!at(syntax, ".") && !at(syntax, "[")) { fail(syntax, "Use 'this.field' in an instance field initializer"); }
    if (at(syntax, "[") && (ahead(syntax, 1).kind !== "string" || ahead(syntax, 2).text !== "]")) {
      fail(syntax, "Indexed instance field initializers require a string literal key");
    }
  }
  return binding(local(state, "@this"));
}

export function superExpression(state, read) {
  const syntax = state.syntax;
  if (at(syntax, "(")) { fail(syntax, "'super(...)' must be the first statement of a derived constructor"); }
  if (state.classBase === "") { fail(syntax, "'super' requires a derived class member"); }
  const receiver = receiverExpression(state);
  const key = accept(syntax, ".") ? memberKey(name(syntax)) : readSubscript(syntax, read);
  const result = value(join(["runtime::read_super(", receiver.code, ", &", state.classBase, ", ", key.code, ")"], ""));
  const parent = expressionShape(state.shapes, receiver);
  if (parent >= 0) {
    result.shape = addShape(state.shapes, "super-member", "", "",
      mutable([parent, expressionShape(state.shapes, key)]), key.choices, state.classBase);
  }
  return result;
}

export function constructExpression(state, read) {
  const syntax = state.syntax;
  observeExpressionEffect(state);
  const first = name(syntax);
  var qualified = first;
  const namespace = isNamespace(state, first);
  if (namespace) {
    expect(syntax, ".");
    qualified = join([first, accept(syntax, "default") ? "default" : name(syntax)], ".");
  }
  const target = moduleBinding(state, qualified);
  if (target.kind !== "class" || local(state, first).target !== "") {
    fail(syntax, join(["Expected a Jayess class after 'new', got '", qualified, "'"], ""));
  }
  observeWorkerEffect(state.effects, target);
  expect(syntax, "(");
  const args = readArguments(syntax, target, read, true, true);
  const instance = value(join(["runtime::new_instance(&", target.target, ", ", args.code, ")"], ""), "record");
  instance.classId = target.target;
  const inputs = shapeIds();
  for (const item of args.items) { push(inputs, expressionShape(state.shapes, item)); }
  instance.shape = addShape(state.shapes, "construct", "record", target.target, inputs);
  return instance;
}
