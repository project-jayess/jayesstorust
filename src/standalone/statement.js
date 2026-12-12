import { mutable, push, join, length } from "jayess:array";
import { at, accept, expect, name, fail } from "./cursor.js";
import { expression } from "./expression.js";
import { declare, leaveScope } from "./symbols.js";

export function block(state) {
  expect(state.syntax, "{");
  const mark = length(state.locals);
  state.depth = state.depth + 1;
  const parts = mutable(["{\n"]);
  while (!accept(state.syntax, "}")) { push(parts, statement(state)); }
  leaveScope(state, mark);
  push(parts, "}\n");
  return join(parts, "");
}

function condition(state) {
  expect(state.syntax, "(");
  const test = expression(state, 0);
  expect(state.syntax, ")");
  return join(["runtime::truthy(&", test.code, ")"], "");
}

function branch(state) {
  const test = condition(state);
  const yes = block(state);
  if (!accept(state.syntax, "else")) { return join(["if ", test, " ", yes], ""); }
  const no = accept(state.syntax, "if") ? branch(state) : block(state);
  return join(["if ", test, " ", yes, "else ", no], "");
}

function declaration(state, writable) {
  const identifier = name(state.syntax);
  expect(state.syntax, "=");
  const source = expression(state, 0);
  expect(state.syntax, ";");
  const target = declare(state, identifier, writable);
  return join(["let ", writable ? "mut " : "", target, " = ", source.code, ";\n"], "");
}

function assignment(state, left) {
  if (!left.writable) { fail(state.syntax, "Expected a mutable assignment target"); }
  const right = expression(state, 0);
  expect(state.syntax, ";");
  if (left.slot !== "") { return join([left.slot, " = ", right.code, ";\n"], ""); }
  return join(["runtime::write(", left.receiver, ", ", left.key, ", ", right.code, ");\n"], "");
}

function forOf(state) {
  expect(state.syntax, "(");
  const writable = accept(state.syntax, "var");
  if (!writable) { expect(state.syntax, "const"); }
  const identifier = name(state.syntax);
  expect(state.syntax, "of");
  const items = expression(state, 0);
  expect(state.syntax, ")");
  const mark = length(state.locals);
  state.depth = state.depth + 1;
  const target = declare(state, identifier, writable);
  state.loops = state.loops + 1;
  const body = block(state);
  state.loops = state.loops - 1;
  leaveScope(state, mark);
  return join(["for ", writable ? "mut " : "", target, " in runtime::iterate(", items.code, ") ", body], "");
}

function statement(state) {
  const syntax = state.syntax;
  if (at(syntax, "{")) { return block(state); }
  if (accept(syntax, "if")) { return branch(state); }
  if (accept(syntax, "while")) {
    const test = condition(state);
    state.loops = state.loops + 1;
    const body = block(state);
    state.loops = state.loops - 1;
    return join(["while ", test, " ", body], "");
  }
  if (accept(syntax, "for")) { return forOf(state); }
  if (accept(syntax, "var")) { return declaration(state, true); }
  if (accept(syntax, "const")) { return declaration(state, false); }
  if (accept(syntax, "return")) {
    if (accept(syntax, ";")) { return "return V::Null;\n"; }
    const result = expression(state, 0);
    expect(syntax, ";");
    return join(["return ", result.code, ";\n"], "");
  }
  if (accept(syntax, "throw")) {
    const result = expression(state, 0);
    expect(syntax, ";");
    return join(["runtime::raise(", result.code, ");\n"], "");
  }
  if (at(syntax, "break") || at(syntax, "continue")) {
    if (state.loops === 0) { fail(syntax, "Loop control requires an enclosing loop"); }
    const action = at(syntax, "break") ? "break" : "continue";
    expect(syntax, action);
    expect(syntax, ";");
    return join([action, ";\n"], "");
  }
  if (accept(syntax, ";")) { return ""; }
  const result = expression(state, 0);
  if (accept(syntax, "=")) { return assignment(state, result); }
  expect(syntax, ";");
  return join(["drop(", result.code, ");\n"], "");
}
