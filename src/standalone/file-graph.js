import { readTextSync } from "jayess:fs";
import { dirname, join as pathJoin } from "jayess:path";
import { startsWith } from "jayess:string";
import { mutable, push, pop, get, length, join } from "jayess:array";
import { readModule } from "./module.js";
import { moduleIndex } from "./module-graph.js";
import { sourceFile } from "./source-path.js";
import { packageSource } from "./package-source.js";
import { assignPackageOwners, rememberPackage } from "./package-owners.js";
import { externalModule } from "./module-specifier.js";

function load(filename) {
  return readModule(readTextSync(filename), filename);
}

function resolveSource(module, specifier) {
  const filename = module.filename;
  if (!startsWith(specifier, "./") && !startsWith(specifier, "../")) {
    return packageSource(filename, specifier);
  }
  const path = sourceFile(pathJoin(dirname(filename), specifier));
  if (path !== "") { return { filename: path, packageRoot: "" }; }
  throw join([filename, ": cannot resolve Jayess module '", specifier, "'"], "");
}

export function fileGraph(entryFilename = "") {
  const entry = load(entryFilename);
  const modules = mutable([entry]);
  const roots = mutable([""]);
  pop(roots);
  var index = 0;
  while (index < length(modules)) {
    const module = get(modules, index);
    if (module === null) { throw "Missing source module"; }
    for (const edge of module.edges) {
      if (edge.specifier !== "" && !externalModule(edge.specifier)) {
        const source = resolveSource(module, edge.specifier);
        rememberPackage(roots, source.packageRoot);
        edge.path = source.filename;
        if (moduleIndex(modules, source.filename) < 0) { push(modules, load(source.filename)); }
      }
    }
    index = index + 1;
  }
  assignPackageOwners(modules, roots);
  return modules;
}
