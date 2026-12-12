import { existsSync, readFileSync, realpathSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { packageExportTargets } from "./package-exports.js";
import { hasUnsupportedSourceExtension, isInside, sourceFile } from "./source-file.js";

export function resolvePackage(importer, specifier) {
  const match = /^(@[\w.-]+\/[\w.-]+|[\w-][\w.-]*)(?:\/(.+))?$/u.exec(specifier);
  if (!match || /[\\*]/u.test(specifier) || specifier.split("/").some((segment) => !segment || segment === "." || segment === "..")) {
    throw new Error(`Unsupported module specifier '${specifier}'`);
  }
  const [, name, subpath] = match;
  let directory = dirname(importer);
  while (true) {
    const root = join(directory, "node_modules", name);
    const metadata = join(root, "package.json");
    if (existsSync(metadata)) return resolveEntry(root, readPackage(metadata, name), name, subpath);
    const parent = dirname(directory);
    if (parent === directory) throw new Error(`Cannot resolve Jayess module '${specifier}': package '${name}' is not installed`);
    directory = parent;
  }
}

function readPackage(metadata, name) {
  const source = readFileSync(metadata, "utf8");
  let pkg;
  try {
    pkg = JSON.parse(source);
  } catch {
    throw new Error(`Package '${name}' has invalid package.json`);
  }
  if (!pkg || typeof pkg !== "object" || Array.isArray(pkg)) {
    throw new Error(`Package '${name}' package.json must contain an object`);
  }
  return pkg;
}

function resolveEntry(root, pkg, name, subpath) {
  const key = subpath ? `./${subpath}` : ".";
  const hasExports = pkg.exports !== undefined;
  const jayessEntry = typeof pkg.jayess === "string" ? pkg.jayess : undefined;
  const targets = hasExports ? packageExportTargets(pkg.exports, key) : [subpath || jayessEntry || pkg.main || "index.js"];
  if (!targets.length) throw new Error(`Package '${name}' has no supported export '${key}'`);
  const packageRoot = realpathSync(root);
  const unavailable = [];
  for (const target of targets) {
    if (typeof target !== "string" || (hasExports && !target.startsWith("./")) || target.includes("*")) {
      throw new Error(`Invalid entry point for package '${name}' at '${key}'`);
    }
    const path = resolve(packageRoot, target);
    if (!isInside(packageRoot, path)) throw new Error(`Package '${name}' entry escapes the package directory`);
    if (hasUnsupportedSourceExtension(path)) {
      unavailable.push(`unsupported source extension in '${target}'`);
      continue;
    }
    const filename = sourceFile(path);
    if (!filename) {
      unavailable.push(`source '${target}' was not found`);
      continue;
    }
    if (!isInside(packageRoot, filename)) throw new Error(`Package '${name}' entry escapes the package directory`);
    return { filename, packageRoot };
  }
  const details = unavailable.join(", ");
  throw new Error(`Package '${name}' has no usable Jayess source for '${key}': ${details}`);
}
