import { realpathSync, statSync } from "node:fs";
import { parseModule } from "../parser.js";
import { analyzeModule, entryFunction } from "../semantic/analyze-module.js";
import { emitEntry } from "../rust/emit-entry.js";
import { entrySupport } from "../rust/entry-support.js";
import { completeSpecializations } from "../semantic/specialize-function.js";
import { resolveBuiltin } from "../stdlib/resolve-builtin.js";
import { validateWorkers } from "../semantic/validate-workers.js";
import { selectFunctions } from "../modules/select-functions.js";
import { readProjectPackage } from "../modules/project-package.js";
import { packageSourceRoots, partialSourceRoots } from "../modules/partial-source-roots.js";
import { partialSourceCatalog } from "../modules/partial-source-catalog.js";

export function transpile(source, { filename = "<source>", dirs, packageJson = "" } = {}) {
  if (typeof source !== "string") throw new TypeError("Jayess source must be a string");
  if (typeof packageJson !== "string") throw new TypeError("packageJson must be a path string");
  const pkg = packageJson ? readProjectPackage(filename, packageJson) : undefined;
  const roots = dirs === undefined ? packageSourceRoots(pkg) : partialSourceRoots(dirs);
  const path = roots.length && filename !== "<source>" && statSync(filename, { throwIfNoEntry: false })?.isFile()
    ? realpathSync(filename) : filename;
  const prepare = partialSourceCatalog(roots, path);
  const prepared = prepare({ source, filename, path });
  const failAt = (offset, message) => { throw prepared.errorAt(offset, message); };
  const fail = (node, message) => failAt(node.offset, message);
  const module = { ...parseModule(prepared.source, filename, 0, { failAt }), id: 0, fail };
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
