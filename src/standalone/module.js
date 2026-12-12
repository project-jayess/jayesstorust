import { mutable, push, pop } from "jayess:array";
import { lex } from "./lexer.js";
import { cursor, peek, take, at, accept, expect, name, string, fail } from "./cursor.js";

function parameterList() {
  const values = mutable([{ identifier: "", fallback: -1 }]);
  pop(values);
  return values;
}

function importNames(state) {
  const bindings = mutable([{ imported: "", local: "" }]);
  pop(bindings);
  expect(state, "{");
  while (!accept(state, "}")) {
    const imported = name(state);
    const local = accept(state, "as") ? name(state) : imported;
    push(bindings, { imported, local });
    if (!accept(state, ",")) {
      expect(state, "}");
      return bindings;
    }
  }
  return bindings;
}

function readImport(state, imports) {
  const bindings = importNames(state);
  expect(state, "from");
  const specifier = string(state);
  expect(state, ";");
  for (const binding of bindings) {
    push(imports, { imported: binding.imported, local: binding.local, specifier, path: "" });
  }
}

function parameters(state) {
  const namesList = parameterList();
  expect(state, "(");
  while (!accept(state, ")")) {
    const identifier = name(state);
    var fallback = -1;
    if (accept(state, "=")) {
      fallback = state.index;
      skipDefault(state);
    }
    push(namesList, { identifier, fallback });
    if (!accept(state, ",")) {
      expect(state, ")");
      return namesList;
    }
  }
  return namesList;
}

function skipDefault(state) {
  var depth = 0;
  while (depth > 0 || (!at(state, ",") && !at(state, ")"))) {
    const item = take(state);
    if (item.kind === "end") { fail(state, "Expected the end of the parameter list"); }
    if (item.kind === "symbol") {
      if (item.text === "(" || item.text === "{" || item.text === "[") { depth = depth + 1; }
      if (item.text === ")" || item.text === "}" || item.text === "]") { depth = depth - 1; }
    }
  }
}

function skipBody(state) {
  expect(state, "{");
  var depth = 1;
  while (depth > 0) {
    const item = take(state);
    if (item.kind === "end") { fail(state, "Expected '}' to close the function"); }
    if (item.kind === "symbol" && item.text === "{") { depth = depth + 1; }
    if (item.kind === "symbol" && item.text === "}") { depth = depth - 1; }
  }
}

export function readModule(source = "", filename = "<source>") {
  const tokens = lex(source, filename);
  const state = cursor(tokens, filename, 0);
  const imports = mutable([{ imported: "", local: "", specifier: "", path: "" }]);
  const functions = mutable([{ identifier: "", exported: false, args: parameterList(), body: 0 }]);
  pop(imports);
  pop(functions);
  while (peek(state).kind !== "end") {
    if (accept(state, "import")) { readImport(state, imports); }
    else {
      const exported = accept(state, "export");
      expect(state, "function");
      const identifier = name(state);
      const args = parameters(state);
      const body = state.index;
      skipBody(state);
      push(functions, { identifier, exported, args, body });
    }
  }
  return { filename, tokens, imports, functions };
}
