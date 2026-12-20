import { join, mutable, pop, push } from "jayess:array";
import { accept, ahead, at, expect, fail, name, peek, take } from "./cursor.js";
import { parameterList, readParameters } from "./parameter-list.js";
import { readBlockStart, skipExpression } from "./token-span.js";

export function classItem(kind = "", key = "", offset = 0, classSide = false, asynchronous = false,
  args = parameterList(), body = -1, computed = -1, generating = false) {
  return { kind, key, offset, classSide, asynchronous, args, body, computed, generating };
}

function classItems() {
  const items = mutable([classItem()]);
  pop(items);
  return items;
}

function classDeclaration(identifier = "", offset = 0, base = "", baseOffset = -1, items = classItems()) {
  return { identifier, offset, base, baseOffset, items };
}

export function classList() {
  const result = mutable([classDeclaration()]);
  pop(result);
  return result;
}

function baseName(state) {
  const base = name(state);
  return accept(state, ".") ? join([base, accept(state, "default") ? "default" : name(state)], ".") : base;
}

function readClassItem(state) {
  const offset = state.index;
  const next = ahead(state, 1);
  const classSide = at(state, "static") && (next.kind === "word" || next.kind === "private" ||
    next.text === "{" || next.text === "[" || next.text === "*");
  if (classSide) {
    take(state);
    if (at(state, "{")) { return classItem("block", "", offset, true, false, parameterList(), readBlockStart(state)); }
  }

  const after = ahead(state, 1);
  const asynchronous = at(state, "async") && peek(state).line === after.line &&
    (after.kind === "word" || after.kind === "private" || after.text === "*" || after.text === "[");
  if (asynchronous) { take(state); }
  const generating = accept(state, "*");
  var computed = -1;
  var key = "";
  if (accept(state, "[")) {
    computed = state.index;
    skipExpression(state, "]", "]");
    expect(state, "]");
  } else {
    key = peek(state).kind === "private" ? take(state).text : name(state);
  }
  if (key === "#constructor") { fail(state, "A private member cannot be named '#constructor'"); }
  const constructor = !classSide && key === "constructor";
  if (at(state, "(")) {
    if (constructor && (asynchronous || generating)) { fail(state, "A class constructor must be synchronous and cannot yield"); }
    const parameters = readParameters(state);
    return classItem(constructor ? "constructor" : "method", key, offset, classSide, asynchronous,
      parameters, readBlockStart(state), computed, generating);
  }
  if (constructor || asynchronous || generating) { fail(state, "Expected '(' after the method name"); }
  expect(state, "=");
  const initial = state.index;
  skipExpression(state, ";", ";");
  expect(state, ";");
  return classItem("field", key, offset, classSide, false, parameterList(), initial, computed);
}

export function readClassHead(state) {
  const offset = state.index;
  const identifier = name(state);
  const baseOffset = accept(state, "extends") ? state.index : -1;
  const base = baseOffset < 0 ? "" : baseName(state);
  return { identifier, offset, base, baseOffset };
}

export function readClass(state) {
  const head = readClassHead(state);
  const items = classItems();
  expect(state, "{");
  while (!accept(state, "}")) {
    if (!accept(state, ";")) { push(items, readClassItem(state)); }
  }
  accept(state, ";");
  return classDeclaration(head.identifier, head.offset, head.base, head.baseOffset, items);
}
