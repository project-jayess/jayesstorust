import { length, mutable, pop, push } from "jayess:array";
import { accept, at, expect, name, peek, string, fail } from "./cursor.js";

function edge(kind, imported, local, specifier, offset) {
  return { kind, imported, local, specifier, path: "", nativeScope: "", offset };
}

export function moduleEdges() {
  const result = mutable([edge("", "", "", "", 0)]);
  pop(result);
  return result;
}

export function expose(edges, local, alias, offset) {
  push(edges, edge("local", local, alias, "", offset));
}

function exportName(state) {
  return accept(state, "default") ? "default" : name(state);
}

function nameList() {
  const bindings = mutable([{ original: "", alias: "", offset: 0 }]);
  pop(bindings);
  return bindings;
}

function names(state) {
  const bindings = nameList();
  expect(state, "{");
  while (!accept(state, "}")) {
    const offset = state.index;
    const original = exportName(state);
    const alias = accept(state, "as") ? exportName(state) : original;
    push(bindings, { original, alias, offset });
    if (!accept(state, ",")) { expect(state, "}"); break; }
  }
  return bindings;
}

function source(state) {
  const specifier = string(state);
  if (specifier === "") { fail(state, "Expected a nonempty module specifier"); }
  expect(state, ";");
  return specifier;
}

export function readImport(state, edges, offset) {
  if (peek(state).kind === "string") {
    push(edges, edge("side", "", "", source(state), offset));
    return;
  }
  var defaultLocal = "";
  if (peek(state).kind === "word") { defaultLocal = name(state); }
  const more = defaultLocal === "" || accept(state, ",");
  var namespace = "";
  const bindings = more && !at(state, "*") ? names(state) : nameList();
  if (more && accept(state, "*")) {
    expect(state, "as");
    namespace = name(state);
  }
  expect(state, "from");
  const specifier = source(state);
  if (defaultLocal !== "") { push(edges, edge("import", "default", defaultLocal, specifier, offset)); }
  if (namespace !== "") { push(edges, edge("import", "*", namespace, specifier, offset)); }
  if (defaultLocal === "" && namespace === "" && length(bindings) === 0) {
    push(edges, edge("side", "", "", specifier, offset));
  }
  for (const binding of bindings) {
    if (binding.alias === "default") { fail(state, "An import requires a local identifier"); }
    push(edges, edge("import", binding.original, binding.alias, specifier, binding.offset));
  }
}

export function readExports(state, edges, offset) {
  if (accept(state, "*")) {
    expect(state, "from");
    push(edges, edge("star", "", "", source(state), offset));
    return;
  }
  const bindings = names(state);
  if (accept(state, "from")) {
    const specifier = source(state);
    if (length(bindings) === 0) { push(edges, edge("side", "", "", specifier, offset)); }
    for (const binding of bindings) {
      push(edges, edge("forward", binding.original, binding.alias, specifier, binding.offset));
    }
  } else {
    expect(state, ";");
    for (const binding of bindings) { expose(edges, binding.original, binding.alias, binding.offset); }
  }
}
