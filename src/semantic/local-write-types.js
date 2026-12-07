import { bindingTargets, declarationTargets } from "../ast/binding-targets.js";
import { isScalarStorage, joinTypes, sameType } from "./value-types.js";
import { inferExpressionShape } from "./infer-expression-shape.js";
import { inferScalarCall } from "./infer-scalar-call.js";
import { inferCallableShape } from "./infer-callable-shape.js";

export function scalarStorageType(initial, writes) {
  return writes && isScalarStorage(initial) ? joinTypes([initial, writes]) : initial;
}

export function collectLocalWriteTypes(body, symbols, moduleScope, active = new Set(), captures) {
  const constraints = [];
  function block(statements, parent, parameters = []) {
    const locals = new Map(parameters.map((name) => [name, null]));
    for (const statement of statements) {
      for (const target of declarationTargets(statement)) {
        locals.set(target.name, { target, mutable: statement.mutable });
      }
    }
    const find = (name) => locals.has(name) ? locals.get(name) : parent(name);
    for (const statement of statements) visit(statement, find);
  }
  function visit(node, find) {
    if (!node || typeof node !== "object") return;
    if (node.kind === "declaration") {
      constraints.push({ target: node.target, value: node.value, find, initializer: true });
    }
    if (node.kind === "assignment" && node.target.kind === "identifier") {
      const binding = find(node.target.name);
      if (binding?.mutable) {
        constraints.push({ target: binding.target, value: node.value, find });
      }
    }
    if (node.kind === "closure") {
      const names = node.parameters.flatMap(({ pattern }) => [...bindingTargets(pattern)].map(({ target }) => target.name));
      block(node.body, find, names);
      return;
    }
    if (node.kind === "if") {
      visit(node.condition, find);
      block(node.consequent, find);
      if (node.alternate) block(node.alternate, find);
      return;
    }
    if (node.kind === "switch") {
      visit(node.discriminant, find);
      for (const branch of node.cases) block(branch.body, find);
      return;
    }
    if (node.kind === "try") {
      block(node.body, find);
      if (node.handler) block(node.handler, find);
      if (node.cleanup) block(node.cleanup, find);
      return;
    }
    if (Array.isArray(node.body)) {
      block(node.body, find);
      if (node.update) block(node.update, find);
      visit(node.condition, find);
      visit(node.iterable, find);
      return;
    }
    for (const child of Object.values(node)) visit(child, find);
  }
  block(body, (name) => captures?.shadows(name) || moduleScope?.bindings.has(name) ? null : undefined);
  if (constraints.every(({ initializer }) => initializer)) return new Map();
  return solveWrites(constraints, symbols, active, captures);
}

function solveWrites(constraints, symbols, active, captures) {
  const initialized = new Set();
  const types = new Map();
  const writes = new Map();
  let changed;
  do {
    changed = false;
    for (const { target, value, find, initializer } of constraints) {
      const context = {
        symbols,
        lookup: (name) => find(name) === null ? captures?.lookup(name) : types.get(find(name)?.target),
        shadows: (name) => find(name) !== undefined,
        call: (node) => inferScalarCall(node, context, symbols, active),
        value: (node) => inferCallableShape(node, context, symbols, active),
      };
      const inferred = inferExpressionShape(value, context);
      if (!inferred || (!initializer && !isScalarStorage(inferred))) continue;
      if (initializer) initialized.add(target);
      else writes.set(target, scalarStorageType(inferred, writes.get(target)));
      if (!initialized.has(target)) continue;
      const previous = types.get(target);
      const joined = scalarStorageType(inferred, previous);
      if (!sameType(joined, previous)) {
        types.set(target, joined);
        changed = true;
      }
    }
  } while (changed);
  return writes;
}
