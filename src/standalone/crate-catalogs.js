import { readTextSync } from "jayess:fs";
import { dirname, join as pathJoin } from "jayess:path";
import { get, kind, parse } from "jayess:json";
import { join, mutable, pop, push } from "jayess:array";
import { loadLegacyCrates } from "./native-crate-config.js";

function packageCatalog(root = "", filename = "", crates = parse("{}"), directory = "") {
  return { root, filename, crates, directory };
}

export function crateCatalogs(entry, settings) {
  const packages = mutable([packageCatalog()]);
  pop(packages);
  return { entry, project: packageCatalog("", settings.projectPackage.filename, settings.rustCrates, settings.crateDirectory),
    packages, legacy: { filename: "", crates: parse("{}") }, legacyRead: false };
}

function packageCrates(catalogs, root) {
  for (const existing of catalogs.packages) {
    if (existing.root === root) { return existing; }
  }
  const filename = pathJoin(root, "package.json");
  const manifest = parse(readTextSync(filename));
  const settings = get(manifest, "jayess");
  const crates = (settings === null ? null : get(settings, "rustCrates")) ?? parse("{}");
  if (kind(crates) !== "object") {
    throw join([filename, ": jayess.rustCrates requires a settings object"], "");
  }
  const catalog = packageCatalog(root, filename, crates, root);
  push(catalogs.packages, catalog);
  return catalog;
}

export function findCrateDeclaration(catalogs, root, name) {
  const preferred = get(catalogs.project.crates, name);
  if (preferred !== null) {
    return { filename: catalogs.project.filename, directory: catalogs.project.directory, definition: preferred };
  }
  if (root !== "") {
    const catalog = packageCrates(catalogs, root);
    const definition = get(catalog.crates, name);
    if (definition !== null) { return { filename: catalog.filename, directory: catalog.directory, definition }; }
  }
  if (!catalogs.legacyRead) {
    catalogs.legacy = loadLegacyCrates(catalogs.entry);
    catalogs.legacyRead = true;
  }
  const filename = catalogs.legacy.filename;
  return { filename, directory: dirname(filename), definition: get(catalogs.legacy.crates, name) ?? parse("null") };
}
