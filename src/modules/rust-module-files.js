import { readFileSync, realpathSync, statSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";

export function rustModuleFileLoader(library) {
  const sourceRoot = dirname(library);
  const realRoot = realpathSync(sourceRoot);
  return (components, paths = []) => {
    let directory = sourceRoot;
    for (const [index, component] of components.slice(0, -1).entries()) {
      directory = paths[index] ? dirname(resolve(directory, paths[index])) : join(directory, component);
    }
    const path = paths.at(-1);
    if (path && isAbsolute(path)) return undefined;
    const target = join(directory, components.at(-1));
    const names = path ? [resolve(directory, path)] : [`${target}.rs`, join(target, "mod.rs")];
    const candidates = names.map((candidate) => resolveModule(candidate, realRoot));
    const found = candidates.filter(Boolean);
    return found.length === 1 ? readFileSync(found[0], "utf8") : undefined;
  };
}

function resolveModule(path, root) {
  let resolved;
  try {
    resolved = realpathSync(path);
  } catch (error) {
    if (error.code === "ENOENT" || error.code === "ENOTDIR") return undefined;
    throw error;
  }
  const pathFromRoot = relative(root, resolved);
  if (pathFromRoot === ".." || pathFromRoot.startsWith(`..${sep}`) || isAbsolute(pathFromRoot)) return undefined;
  return statSync(resolved, { throwIfNoEntry: false })?.isFile() ? resolved : undefined;
}
