import { declarationTargets } from "../ast/binding-targets.js";

export function createModuleScope(module, symbols) {
  const bindings = new Map();
  for (const statement of module.initializers) {
    for (const target of declarationTargets(statement)) declare(target, statement.mutable);
  }
  for (const [name, imported] of symbols) {
    if (imported.staticName) bindings.set(name, { ...imported, mutable: false, imported: true, origin: imported });
  }
  return { bindings, closure: null, control: {}, parent: null, filename: module.filename };

  function declare(target, mutable) {
    if (symbols.has(target.name) || bindings.has(target.name)) {
      module.fail(target, `Duplicate module binding '${target.name}'`);
    }
    const staticName = `JAYESS_GLOBAL_${bindings.size}`;
    const ownerPath = module.id === 0 ? "crate" : `crate::jayess_module_${module.id}`;
    const binding = { mutable, staticName, staticPath: `${ownerPath}::${staticName}` };
    bindings.set(target.name, binding);
    target.binding = binding;
  }
}

