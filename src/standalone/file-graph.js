import { readTextSync } from "jayess:fs";
import { dirname, join as pathJoin } from "jayess:path";
import { startsWith } from "jayess:string";
import { mutable, push, pop, get, length, join } from "jayess:array";
import { readModule } from "./module.js";
import { edgeError, moduleIndex } from "./module-graph.js";
import { inside, sourceFile } from "./source-path.js";
import { packageSource } from "./package-source.js";
import { assignPackageOwners, rememberPackage } from "./package-owners.js";
import { externalModule } from "./module-specifier.js";
import { emptyPartialCatalog } from "./partial-source-catalog.js";

function load(path, filename, catalog, packageRoot) {
  const module = readModule(readTextSync(path), path, filename, catalog);
  module.packageRoot = packageRoot;
  return module;
}

function resolveSource(module, edge) {
  const specifier = edge.specifier;
  if (!startsWith(specifier, "./") && !startsWith(specifier, "../")) {
    try { return packageSource(module.path, specifier); }
    catch (message) { edgeError(module, edge.offset, message); }
  } else {
    const path = sourceFile(pathJoin(dirname(module.path), specifier));
    if (path !== "") {
      const root = module.packageRoot;
      return { filename: path, packageRoot: root !== "" && inside(root, path) ? root : "" };
    }
    edgeError(module, edge.offset, join(["Cannot resolve Jayess module '", specifier, "'"], ""));
  }
  return { filename: "", packageRoot: "" };
}

export function fileGraph(entryPath = "", filename = entryPath, catalog = emptyPartialCatalog()) {
  const entry = load(entryPath, filename, catalog, "");
  const modules = mutable([entry]);
  const externalCatalog = emptyPartialCatalog();
  const roots = mutable([""]);
  pop(roots);
  var index = 0;
  while (index < length(modules)) {
    const module = get(modules, index);
    if (module === null) { throw "Missing source module"; }
    for (const edge of module.edges) {
      if (edge.specifier !== "" && !externalModule(edge.specifier)) {
        const source = resolveSource(module, edge);
        rememberPackage(roots, source.packageRoot);
        edge.path = source.filename;
        if (moduleIndex(modules, source.filename) < 0) {
          const sourceCatalog = source.packageRoot === "" ? catalog : externalCatalog;
          push(modules, load(source.filename, source.filename, sourceCatalog, source.packageRoot));
        }
      }
    }
    index = index + 1;
  }
  assignPackageOwners(modules, roots);
  return modules;
}
