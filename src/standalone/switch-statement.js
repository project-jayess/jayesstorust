import { join, length, mutable, push } from "jayess:array";
import { accept, at, expect, fail } from "./cursor.js";
import { leaveScope, temporary } from "./symbols.js";
import { endTarget, startSwitch } from "./transfer-scope.js";

function readArm(state, readStatement) {
  const mark = length(state.locals);
  state.depth = state.depth + 1;
  const syntax = state.syntax;
  const parts = mutable(["{\n"]);
  while (!at(syntax, "case") && !at(syntax, "default") && !at(syntax, "}")) {
    push(parts, readStatement());
  }
  leaveScope(state, mark);
  push(parts, "}\n");
  return join(parts, "");
}

export function switchStatement(state, readExpression, readStatement, names) {
  const syntax = state.syntax;
  expect(syntax, "(");
  const input = readExpression();
  expect(syntax, ")");
  expect(syntax, "{");
  const discriminant = temporary(state);
  const target = startSwitch(state, names);
  const parts = mutable([join([target.label, ": {\nlet ", discriminant, " = ", input, ";\n"], "")]);
  var hasCase = false;
  var fallback = "";
  while (!accept(syntax, "}")) {
    if (accept(syntax, "case")) {
      const label = readExpression();
      expect(syntax, ":");
      push(parts, join([hasCase ? "else if " : "if ", "runtime::equals(&", discriminant, ", &(",
        label, ")) ", readArm(state, readStatement)], ""));
      hasCase = true;
    } else {
      expect(syntax, "default");
      if (fallback !== "") { fail(syntax, "Duplicate default arm"); }
      expect(syntax, ":");
      fallback = readArm(state, readStatement);
    }
  }
  endTarget(state);
  if (fallback !== "") { push(parts, join([hasCase ? "else " : "", fallback], "")); }
  push(parts, "}\n");
  return join(parts, "");
}
