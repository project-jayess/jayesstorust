import { get, join, mutable, push, pop } from "jayess:array";
import { cursor, fail } from "./cursor.js";
import { externalModule } from "./module-specifier.js";

export function moduleIndex(modules, filename) {
  var index = 0;
  for (const module of modules) {
    if (module.filename === filename) { return index; }
    index = index + 1;
  }
  return -1;
}

export function edgeError(module, offset, message) {
  fail(cursor(module.tokens, module.filename, offset), message);
}

function contains(values, index) {
  for (const value of values) { if (value === index) { return true; } }
  return false;
}

function visit(modules, index, active, ordered) {
  if (contains(ordered, index)) { return; }
  const module = get(modules, index);
  if (module === null) { throw "Missing source module"; }
  push(active, index);
  for (const edge of module.edges) {
    if (edge.specifier !== "" && !externalModule(edge.specifier)) {
      const dependency = moduleIndex(modules, edge.path);
      if (dependency < 0) { edgeError(module, edge.offset, join(["Use transpileFile() to load '", edge.specifier, "'"], "")); }
      if (contains(active, dependency)) { edgeError(module, edge.offset, join(["Circular import of '", edge.specifier, "'"], "")); }
      visit(modules, dependency, active, ordered);
    }
  }
  pop(active);
  push(ordered, index);
}

export function dependencyOrder(modules) {
  const active = mutable([0]);
  const ordered = mutable([0]);
  pop(active);
  pop(ordered);
  visit(modules, 0, active, ordered);
  return ordered;
}
