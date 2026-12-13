import { join, length, mutable, pop, push } from "jayess:array";
import { accept, expect, name } from "./cursor.js";
import { skipExpression } from "./token-span.js";
import { bindingHead, emptyBindingHead, isBindingPattern } from "./binding-head.js";

export function parameter(identifier = "", fallback = -1, rest = false, pattern = emptyBindingHead()) {
  return { identifier, fallback, rest, pattern };
}

export function parameterList() {
  const result = mutable([parameter()]);
  pop(result);
  return result;
}

export function readParameters(syntax) {
  const result = parameterList();
  expect(syntax, "(");
  while (!accept(syntax, ")")) {
    const rest = accept(syntax, "...");
    const pattern = !rest && isBindingPattern(syntax) ? bindingHead(syntax) : emptyBindingHead();
    const identifier = pattern.start < 0 ? name(syntax) : "";
    var fallback = -1;
    if (rest) {
      push(result, parameter(identifier, fallback, rest, pattern));
      expect(syntax, ")");
      break;
    }
    if (accept(syntax, "=")) {
      fallback = syntax.index;
      skipExpression(syntax, ",", ")");
    }
    push(result, parameter(identifier, fallback, rest, pattern));
    if (!accept(syntax, ",")) { expect(syntax, ")"); break; }
  }
  return result;
}

export function parameterArity(parameters) {
  var minimum = 0;
  var position = 0;
  for (const parameter of parameters) {
    if (parameter.rest) { return { minimum, maximum: -1 }; }
    position = position + 1;
    if (parameter.fallback < 0) { minimum = position; }
  }
  return { minimum, maximum: length(parameters) };
}

export function parameterKinds(parameters) {
  const kinds = mutable([""]);
  pop(kinds);
  for (const item of parameters) {
    if (item.rest) { break; }
    const kind = item.pattern.kind;
    push(kinds, kind !== "" && item.fallback >= 0 ? join([kind, "?"], "") : kind);
  }
  return kinds;
}
