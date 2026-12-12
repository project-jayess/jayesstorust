import { readTextSync } from "jayess:fs";
import { dirname, join as pathJoin } from "jayess:path";
import { startsWith } from "jayess:string";
import { mutable, push, pop, get, length, join } from "jayess:array";
import { readModule } from "./module.js";
import { moduleIndex } from "./link.js";
import { sourceFile } from "./source-path.js";
import { packageSource } from "./package-source.js";

function load(path) {
  return readModule(readTextSync(path), path);
}

function sourcePath(filename, specifier) {
  if (!startsWith(specifier, "./") && !startsWith(specifier, "../")) {
    return packageSource(filename, specifier);
  }
  const path = sourceFile(pathJoin(dirname(filename), specifier));
  if (path !== "") { return path; }
  throw join([filename, ": cannot resolve Jayess module '", specifier, "'"], "");
}

function includesIndex(values, index) {
  for (const value of values) { if (value === index) { return true; } }
  return false;
}

function checkCycles(modules, current, active, done) {
  if (includesIndex(done, current)) { return; }
  const module = get(modules, current);
  if (module === null) { throw "Missing source module"; }
  if (includesIndex(active, current)) { throw join([module.filename, ": cyclic source import"], ""); }
  push(active, current);
  for (const binding of module.imports) {
    if (binding.path !== "") {
      checkCycles(modules, moduleIndex(modules, binding.path), active, done);
    }
  }
  pop(active);
  push(done, current);
}

export function fileGraph(entryFilename = "") {
  const entry = load(entryFilename);
  const modules = mutable([entry]);
  var index = 0;
  while (index < length(modules)) {
    const module = get(modules, index);
    if (module === null) { throw "Missing source module"; }
    for (const binding of module.imports) {
      if (!startsWith(binding.specifier, "jayess:")) {
        const path = sourcePath(module.filename, binding.specifier);
        binding.path = path;
        if (moduleIndex(modules, path) < 0) { push(modules, load(path)); }
      }
    }
    index = index + 1;
  }
  const active = mutable([0]);
  const done = mutable([0]);
  pop(active);
  pop(done);
  checkCycles(modules, 0, active, done);
  return modules;
}
