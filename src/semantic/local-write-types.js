import { bindingTargets, declarationTargets } from "../ast/binding-targets.js";
import { isScalarStorage, joinTypes, sameType } from "./value-types.js";
import { inferExpressionShape } from "./infer-expression-shape.js";
import { inferScalarCall } from "./infer-scalar-call.js";
import { inferCallableShape } from "./infer-callable-shape.js";
import { inferPatternShape } from "./infer-pattern-shape.js";

export function scalarStorageType(initial, writes) {
  return writes && isScalarStorage(initial) ? joinTypes([initial, writes]) : initial;
}

export function collectLocalWriteTypes(body, symbols, moduleScope, {
  recursiveAssumption, captures, active = new Set(recursiveAssumption ? [recursiveAssumption.fn] : []),
} = {}) {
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
    if (node.kind === "declaration" || node.kind === "destructure") {
      constraints.push({ target: node.target, value: node.value, find, initializer: true });
    }
    if (node.kind === "patternAssignment" ||
        (node.kind === "assignment" && node.target.kind === "identifier" && find(node.target.name)?.mutable)) {
      constraints.push({ target: node.target, value: node.value, find });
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
      for (const { label, body } of node.cases) {
        visit(label, find);
        block(body, find);
      }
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
  return solveWrites(constraints, { symbols, active, captures, recursiveAssumption });
}

function writeContext(find, types, analysis, bindings) {
  const { symbols, active, captures, recursiveAssumption } = analysis;
  const context = {
    symbols,
    recursiveAssumption,
    lookup: (name) => {
      if (bindings?.has(name)) return bindings.get(name);
      const local = find(name);
      return local === null ? captures?.lookup(name) : types.get(local?.target);
    },
    shadows: (name) => bindings?.has(name) || find(name) !== undefined,
    call: (node) => inferScalarCall(node, context, symbols, active),
    value: (node) => inferCallableShape(node, context, symbols, active),
    withBindings: (projected) => writeContext(find, types, analysis, projected),
  };
  return context;
}

function solveWrites(constraints, analysis) {
  const initialized = new Set();
  const types = new Map();
  const writes = new Map();
  let changed;
  do {
    changed = false;
    for (const { target, value, find, initializer } of constraints) {
      const context = writeContext(find, types, analysis);
      const inferred = inferExpressionShape(value, context);
      if (inferred === undefined) continue;
      const slots = target.kind === "identifier" ? [[target, inferred]]
        : inferPatternShape(target, inferred, context, { assignment: !initializer });
      for (const [leaf, type] of slots ?? []) {
        const slot = initializer ? leaf : mutableBindingTarget(leaf, type, find);
        if (!slot) continue;
        if (initializer) initialized.add(slot);
        else writes.set(slot, scalarStorageType(type, writes.get(slot)));
        if (!initialized.has(slot)) continue;
        const previous = types.get(slot);
        const joined = scalarStorageType(type, previous);
        if (!sameType(joined, previous)) {
          types.set(slot, joined);
          changed = true;
        }
      }
    }
  } while (changed);
  return writes;
}

function mutableBindingTarget(leaf, type, find) {
  if (leaf.kind !== "identifier" || !isScalarStorage(type)) return undefined;
  const local = find(leaf.name);
  return local?.mutable ? local.target : undefined;
}
