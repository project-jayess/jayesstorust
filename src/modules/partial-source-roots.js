import { lstatSync, readdirSync, realpathSync } from "node:fs";
import { dirname, extname, join, resolve } from "node:path";

export function partialSourceRoots(value, base = process.cwd()) {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.some((path) => typeof path !== "string" || !path.trim())) {
    throw new TypeError("dirs must be an array of nonempty directory paths");
  }
  return value.map((path) => resolve(base, path));
}

export function packageSourceRoots(pkg) {
  return pkg ? partialSourceRoots(pkg.settings.dirs, dirname(pkg.filename)) : [];
}

export function* partialSourceFiles(roots) {
  const visited = new Set();
  function* walk(directory) {
    if (visited.has(directory)) return;
    visited.add(directory);
    for (const name of readdirSync(directory).sort()) {
      if (name === "node_modules" || name === ".git") continue;
      const path = join(directory, name);
      const item = lstatSync(path);
      if (item.isDirectory()) yield* walk(path);
      else if (item.isFile() && extname(path) === ".js") yield path;
    }
  }
  for (const root of roots) {
    if (!lstatSync(root, { throwIfNoEntry: false })?.isDirectory()) {
      throw new Error(`Partial class source directory '${root}' must be a directory`);
    }
    yield* walk(realpathSync(root));
  }
}
