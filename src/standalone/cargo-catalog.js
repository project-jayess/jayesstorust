import { readTextSync, statSync } from "jayess:fs";
import { get, kind, parse } from "jayess:json";
import { parse as parseToml } from "jayess:toml";
import { join as pathJoin } from "jayess:path";
import { join, mutable, pop, push } from "jayess:array";
import { nearestFile } from "./project-metadata.js";

export function cargoCatalog(entry, manifest, buildDirectory) {
  const tables = mutable([{ filename: "", dependencies: parse("{}") }]);
  pop(tables);
  return { entry, manifest, buildDirectory, tables };
}

function readDependencies(catalog, filename) {
  for (const table of catalog.tables) {
    if (table.filename === filename) { return table.dependencies; }
  }
  var dependencies = parse("{}");
  if (filename !== "" && statSync(filename).isFile) {
    const document = parseToml(readTextSync(filename));
    dependencies = get(document, "dependencies") ?? dependencies;
    if (kind(dependencies) !== "object") {
      throw join([filename, ": [dependencies] must be a Cargo table"], "");
    }
  }
  push(catalog.tables, { filename, dependencies });
  return dependencies;
}

function lookup(catalog, filename, name) {
  return { filename, definition: get(readDependencies(catalog, filename), name) ?? parse("null") };
}

export function findCargoDependency(catalog, root, name) {
  if (root !== "") {
    const installed = lookup(catalog, pathJoin(root, "Cargo.toml"), name);
    if (kind(installed.definition) !== "null") { return installed; }
  }
  const selected = catalog.manifest;
  if (selected !== "" && !statSync(selected).isFile) {
    throw join([selected, ": Cargo manifest was not found"], "");
  }
  return lookup(catalog, selected === "" ? nearestFile(catalog.entry, "Cargo.toml") : selected, name);
}
