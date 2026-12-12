import { mutable, push, pop, length, join } from "jayess:array";
import { parseFloat } from "jayess:number";
import { peek, take, at, accept, expect, name, fail } from "./cursor.js";
import { local, callable } from "./symbols.js";
import { quote } from "./rust-text.js";
import { value, binding, member, textValue, numberValue, binary, unary, conditional } from "./rust-expression.js";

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

export function expression(state, minimum) {
  var left = prefix(state);
  var next = peek(state.syntax);
  var level = priority(next.text);
  while (next.kind === "symbol" && level >= minimum && level > 0) {
    if (next.text === "**" && left.unaryBase) {
      fail(state.syntax, "Parenthesize a unary expression used as an exponentiation base");
    }
    const op = take(state.syntax).text;
    const right = expression(state, op === "**" ? level : level + 1);
    left = value(binary(op, left.code, right.code));
    next = peek(state.syntax);
    level = priority(next.text);
  }
  if (minimum === 0 && accept(state.syntax, "?")) {
    const yes = expression(state, 0);
    expect(state.syntax, ":");
    const no = expression(state, 0);
    return value(conditional(left.code, yes.code, no.code));
  }
  return left;
}

function prefix(state) {
  const syntax = state.syntax;
  if (at(syntax, "!") || at(syntax, "-") || at(syntax, "+")) {
    const op = take(syntax).text;
    return value(unary(op, prefix(state).code), true);
  }
  var item = primary(state);
  while (at(syntax, ".") || at(syntax, "[")) {
    if (accept(syntax, ".")) {
      item = member(item.code, textValue(name(syntax)));
    } else {
      expect(syntax, "[");
      const key = expression(state, 0);
      expect(syntax, "]");
      item = member(item.code, key.code);
    }
  }
  return item;
}

function bound(state, name) {
  const symbol = local(state, name);
  if (symbol.target === "") { fail(state.syntax, join(["Unknown binding '", name, "'"], "")); }
  return binding(symbol);
}

function list(state, close) {
  const parts = mutable([""]);
  pop(parts);
  while (!accept(state.syntax, close)) {
    push(parts, expression(state, 0).code);
    if (!accept(state.syntax, ",")) { expect(state.syntax, close); break; }
  }
  return { code: join(parts, ", "), count: length(parts) };
}

function call(state, identifier) {
  const target = callable(state, identifier);
  const args = list(state, ")");
  if (args.count < target.minimum || (target.maximum >= 0 && args.count > target.maximum)) {
    fail(state.syntax, join(["Unsupported number of arguments to '", identifier, "'"], ""));
  }
  return value(join([target.target, "(vec![", args.code, "])"], ""));
}

function object(state) {
  const parts = mutable([""]);
  pop(parts);
  while (!accept(state.syntax, "}")) {
    const item = peek(state.syntax);
    const key = item.kind === "string" ? take(state.syntax).text : name(state.syntax);
    const field = accept(state.syntax, ":") ? expression(state, 0) : bound(state, key);
    push(parts, join(["(", quote(key), ", ", field.code, ")"], ""));
    if (!accept(state.syntax, ",")) { expect(state.syntax, "}"); return join(parts, ", "); }
  }
  return join(parts, ", ");
}

function primary(state) {
  const syntax = state.syntax;
  const item = peek(syntax);
  if (item.kind === "number") {
    if (parseFloat(item.text) === null) { fail(syntax, "Expected a finite numeric literal"); }
    take(syntax);
    return value(numberValue(item.text));
  }
  if (item.kind === "string") { return value(textValue(take(syntax).text)); }
  if (accept(syntax, "true")) { return value("V::Bool(true)"); }
  if (accept(syntax, "false")) { return value("V::Bool(false)"); }
  if (accept(syntax, "null")) { return value("V::Null"); }
  if (accept(syntax, "(")) {
    const inner = expression(state, 0);
    expect(syntax, ")");
    inner.unaryBase = false;
    return inner;
  }
  if (accept(syntax, "[")) { return value(join(["V::array(vec![", list(state, "]").code, "])"], "")); }
  if (accept(syntax, "{")) { return value(join(["V::record(vec![", object(state), "])"], "")); }
  const identifier = name(syntax);
  if (accept(syntax, "(")) { return call(state, identifier); }
  return bound(state, identifier);
}
