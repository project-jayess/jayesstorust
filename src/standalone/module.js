import { mutable, pop, push } from "jayess:array";
import { lex } from "./lexer.js";
import { cursor, peek, at, accept, expect } from "./cursor.js";
import { expose, moduleEdges, readExports, readImport } from "./module-edges.js";
import { functionList, globalList, readFunction, readGlobal } from "./module-declarations.js";
import { readAsyncModifier } from "./async-head.js";
import { classList, readClass } from "./class-declaration.js";

export function readModule(source = "", filename = "<source>") {
  const tokens = lex(source, filename);
  const state = cursor(tokens, filename, 0);
  const edges = moduleEdges();
  const functions = functionList();
  const globals = globalList();
  const classes = classList();
  const initializers = mutable([""]);
  pop(initializers);
  while (peek(state).kind !== "end") {
    const offset = state.index;
    if (accept(state, "import")) {
      readImport(state, edges, offset);
      continue;
    }
    const exported = accept(state, "export");
    if (exported && (at(state, "{") || at(state, "*"))) {
      readExports(state, edges, offset);
      continue;
    }
    const defaultExport = exported && accept(state, "default");
    if (accept(state, "class")) {
      const declaration = readClass(state);
      push(classes, declaration);
      push(initializers, "class");
      if (exported) { expose(edges, declaration.identifier, defaultExport ? "default" : declaration.identifier, declaration.offset); }
      continue;
    }
    if (!defaultExport && (at(state, "var") || at(state, "const"))) {
      const writable = accept(state, "var");
      if (!writable) { expect(state, "const"); }
      const global = readGlobal(state, writable);
      push(globals, global);
      push(initializers, "global");
      if (exported) { expose(edges, global.identifier, global.identifier, global.offset); }
      continue;
    }
    const asynchronous = readAsyncModifier(state);
    expect(state, "function");
    const declaration = readFunction(state, defaultExport, asynchronous);
    push(functions, declaration);
    if (exported) {
      expose(edges, declaration.identifier, defaultExport ? "default" : declaration.identifier, declaration.offset);
    }
  }
  return { filename, packageRoot: "", tokens, edges, functions, globals, classes, initializers };
}
