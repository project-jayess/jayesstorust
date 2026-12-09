import { resolveBindings } from "./resolve-bindings.js";
import { createModuleScope } from "./module-scope.js";
import { registerSpecializations } from "./specialize-function.js";
import { bindClassStatics, installClasses } from "./class-declarations.js";
import { markModuleAwaits } from "../ast/module-await.js";
import { linkClassBases } from "./class-inheritance.js";
import { linkClassKeyChecks } from "./class-key-validation.js";

export function analyzeModule(module, classes = new Map()) {
  const { fail } = module;
  const symbols = new Map();
  const awaits = markModuleAwaits(module.initializers);
  installClasses(module, symbols, classes);
  const addSymbol = (identifier, value) => {
    const { name } = identifier;
    if (symbols.has(name)) fail(identifier, `Duplicate function or import '${name}'`);
    symbols.set(name, value);
  };
  for (const [index, fn] of module.functions.entries()) {
    const { name } = fn.name;
    fn.rustName = name === "main" ? "jayess_main" : `jayess_fn_${index}`;
    fn.rustPath = module.id === 0 ? `crate::${fn.rustName}` : `crate::jayess_module_${module.id}::${fn.rustName}`;
    if (name !== null) addSymbol(fn.name, fn);
  }
  for (const edge of module.imports) {
    for (const { imported, local } of edge.bindings) {
      if (imported === "*") {
        addSymbol(local, { namespace: edge.target.exportsByName });
      } else {
        const target = edge.target.exportsByName.get(imported);
        if (!target) fail(local, `Module '${edge.specifier}' has no export '${imported}'`);
        addSymbol(local, target);
      }
    }
  }
  linkClassBases(module, symbols);
  linkClassKeyChecks(module, symbols);
  const scope = createModuleScope(module, symbols);
  bindClassStatics(module);
  module.exportsByName = collectExports(module, new Map([...symbols, ...scope.bindings]));

  for (const fn of module.functions) registerSpecializations(fn, symbols, scope, fail);
  if (module.initializers.length) {
    module.initializer = { body: module.initializers, params: [], awaits };
    resolveBindings(module.initializer, symbols, fail, scope);
  }
}

function collectExports(module, symbols) {
  const exported = new Map();
  function add(name, fn, node) {
    if (!fn || fn.namespace) module.fail(node, `Cannot export unknown or unsupported binding '${name}'`);
    if (exported.has(name)) module.fail(node, `Duplicate export '${name}'`);
    exported.set(name, fn.origin ?? fn);
  }

  for (const edge of module.exports) {
    if (edge.fn) add(edge.name, edge.fn, edge);
    if (edge.bindings) {
      const from = edge.target?.exportsByName ?? symbols;
      for (const { original, alias } of edge.bindings) {
        add(alias.name, from.get(original.name), original);
      }
    }
  }

  const stars = new Map();
  const ambiguous = new Set();
  for (const edge of module.exports) {
    if (!edge.all) continue;
    for (const [name, fn] of edge.target.exportsByName) {
      if (name === "default" || exported.has(name) || ambiguous.has(name)) continue;
      if (stars.has(name) && stars.get(name) !== fn) {
        stars.delete(name);
        ambiguous.add(name);
      } else {
        stars.set(name, fn);
      }
    }
  }
  for (const [name, fn] of stars) exported.set(name, fn);
  return exported;
}

export function entryFunction(module) {
  const main = module.functions.find((fn) => fn.name.name === "main" && !fn.classRole);
  if (!main) return undefined;
  if (main.parameters.length) module.fail(main.parameters[0].pattern, "The entry function must have no parameters");
  const variant = main.specialize([]);
  if (variant.returnType !== "number" && !(variant.neverReturns && variant.throws !== undefined)) {
    module.fail(main.name, "The entry function must return a number");
  }
  return variant;
}
