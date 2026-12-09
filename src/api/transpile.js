import { parseModule } from "../parser.js";
import { analyzeModule, entryFunction } from "../semantic/analyze-module.js";
import { emitEntry } from "../rust/emit-entry.js";
import { entrySupport } from "../rust/entry-support.js";
import { syntaxError } from "../diagnostic.js";
import { completeSpecializations } from "../semantic/specialize-function.js";
import { resolveBuiltin } from "../stdlib/resolve-builtin.js";
import { validateWorkers } from "../semantic/validate-workers.js";
import { selectFunctions } from "../modules/select-functions.js";

export function transpile(source, { filename = "<source>" } = {}) {
  if (typeof source !== "string") throw new TypeError("Jayess source must be a string");
  const fail = (node, message) => { throw syntaxError(source, filename, node.offset, message); };
  const module = { ...parseModule(source, filename), id: 0, fail };
  for (const edge of [...module.imports, ...module.exports]) {
    if (edge.specifier !== undefined && !resolveBuiltin(edge, fail)) {
      fail(edge, "Static dependencies require transpileFile()");
    }
    if (edge.target?.fileOnly) fail(edge, `'${edge.specifier}' requires transpileFile() to emit its Cargo dependency`);
  }
  analyzeModule(module);
  const main = entryFunction(module);
  completeSpecializations(module);
  validateWorkers([module]);
  const reachable = selectFunctions({ entry: module, ordered: [module] });
  for (const target of reachable) {
    if (target.assetArgument) fail({ offset: 0 }, "Packaged assets require transpileFile()");
    const dependency = target.dependency ?? target.dependencies?.[0];
    if (dependency) fail({ offset: 0 }, `Cargo dependency '${dependency.name}' requires transpileFile()`);
  }
  return emitEntry(module, main, { support: entrySupport([module], reachable) });
}
